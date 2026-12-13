import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { makeClient, rlsConfig, uniqueAccount } from './helpers.js';

const suite = rlsConfig ? describe : describe.skip;

suite('RLS: изоляция пользователей', () => {
  let admin;
  let anon;
  let clientA;
  let clientB;
  let userA;
  let userB;
  let item;

  beforeAll(async () => {
    admin = await makeClient(rlsConfig.serviceKey);
    anon = await makeClient(rlsConfig.anonKey);

    const accountA = uniqueAccount('a');
    const accountB = uniqueAccount('b');

    const createdA = await admin.auth.admin.createUser({
      email: accountA.email,
      password: accountA.password,
      email_confirm: true,
      user_metadata: { username: accountA.username, display_name: 'RLS A' },
    });
    if (createdA.error) throw createdA.error;
    userA = createdA.data.user;

    const createdB = await admin.auth.admin.createUser({
      email: accountB.email,
      password: accountB.password,
      email_confirm: true,
      user_metadata: { username: accountB.username, display_name: 'RLS B' },
    });
    if (createdB.error) throw createdB.error;
    userB = createdB.data.user;

    clientA = await makeClient(rlsConfig.anonKey, { auth: true });
    clientB = await makeClient(rlsConfig.anonKey, { auth: true });

    const loginA = await clientA.auth.signInWithPassword({
      email: accountA.email,
      password: accountA.password,
    });
    if (loginA.error) throw loginA.error;

    const loginB = await clientB.auth.signInWithPassword({
      email: accountB.email,
      password: accountB.password,
    });
    if (loginB.error) throw loginB.error;
  }, 30000);

  afterAll(async () => {
    if (admin && userA?.id) await admin.auth.admin.deleteUser(userA.id);
    if (admin && userB?.id) await admin.auth.admin.deleteUser(userB.id);
  }, 30000);

  it('1. триггер создаёт профиль с логином', async () => {
    const { data, error } = await clientA
      .from('profiles')
      .select('id,username')
      .eq('id', userA.id)
      .single();

    expect(error).toBeNull();
    expect(data.username).toMatch(/^rlsa/);
  });

  it('2. A создаёт карточку и видит её только A', async () => {
    const content = {
      type: 'npc',
      title: 'RLS-карточка',
      subtitle: 'проверка',
      sections: [{ label: 'Тест', text: 'значение' }],
    };

    const created = await clientA
      .from('items')
      .insert({
        user_id: userA.id,
        type: 'npc',
        ruleset: '5e',
        title: 'RLS-карточка',
        subtitle: 'проверка',
        content,
      })
      .select('id,type,title,content,user_id')
      .single();

    expect(created.error).toBeNull();
    item = created.data;
    expect(item.user_id).toBe(userA.id);
    expect(item.content).toEqual(content);

    const own = await clientA.from('items').select('id').eq('id', item.id);
    expect(own.error).toBeNull();
    expect(own.data).toHaveLength(1);

    const other = await clientB.from('items').select('id').eq('id', item.id);
    expect(other.error).toBeNull();
    expect(other.data).toHaveLength(0);

    const guest = await anon.from('items').select('id').eq('id', item.id);
    expect(guest.error).toBeNull();
    expect(guest.data).toHaveLength(0);
  });

  it('3. B не может изменить чужую карточку', async () => {
    const changed = await clientB
      .from('items')
      .update({ title: 'Взломано' })
      .eq('id', item.id)
      .select('id,title');

    expect(changed.error).toBeNull();
    expect(changed.data).toHaveLength(0);

    const { data, error } = await clientA
      .from('items')
      .select('title')
      .eq('id', item.id)
      .single();

    expect(error).toBeNull();
    expect(data.title).toBe('RLS-карточка');
  });

  it('4. B не может удалить чужую карточку', async () => {
    const removed = await clientB
      .from('items')
      .delete()
      .eq('id', item.id)
      .select('id');

    expect(removed.error).toBeNull();
    expect(removed.data).toHaveLength(0);

    const { data, error } = await clientA
      .from('items')
      .select('id')
      .eq('id', item.id);

    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it('5. настройки изолированы между A, B и anon', async () => {
    const written = await clientA.from('user_settings').upsert(
      {
        user_id: userA.id,
        key: 'params',
        value: { level: 7, tone: 'gloomy' },
      },
      { onConflict: 'user_id,key' }
    );
    expect(written.error).toBeNull();

    const own = await clientA.from('user_settings').select('key,value');
    expect(own.error).toBeNull();
    expect(own.data).toHaveLength(1);

    const other = await clientB.from('user_settings').select('key,value');
    expect(other.error).toBeNull();
    expect(other.data).toHaveLength(0);

    const guest = await anon.from('user_settings').select('key,value');
    expect(guest.error).toBeNull();
    expect(guest.data).toHaveLength(0);
  });

  it('6. невалидный тип отклоняется ограничением Postgres', async () => {
    const created = await clientA.from('items').insert({
      user_id: userA.id,
      type: 'dragon',
      ruleset: '5e',
      title: 'Плохая карточка',
      content: { type: 'dragon' },
    });

    expect(created.error).not.toBeNull();
    expect(created.error.code).toBe('23514');
  });
});

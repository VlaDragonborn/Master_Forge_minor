import classes from './SectionBlock.module.css';

export default function SectionBlock({ label, text, items }) {
  return (
    <section className={classes.section}>
      <h3 className={classes.label}>{label}</h3>
      {Array.isArray(items) ? (
        <ul className={classes.list}>
          {items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className={classes.text}>{text}</p>
      )}
    </section>
  );
}

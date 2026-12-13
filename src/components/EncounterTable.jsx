import { Table } from '@mantine/core';
import classes from './EncounterTable.module.css';

export default function EncounterTable({ table }) {
  if (!table?.head?.length || !table?.rows?.length) return null;
  return (
    <Table.ScrollContainer minWidth={420} className={classes.scroller}>
      <Table className={classes.table} aria-label="Состав столкновения">
        <Table.Caption className="dm-visually-hidden">Состав столкновения</Table.Caption>
        <Table.Thead>
          <Table.Tr>
            {table.head.map((cell, index) => (
              <Table.Th key={`${cell}-${index}`} scope="col">
                {cell}
              </Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {table.rows.map((row, rowIndex) => (
            <Table.Tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <Table.Td key={`${cellIndex}-${cell}`}>{cell}</Table.Td>
              ))}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

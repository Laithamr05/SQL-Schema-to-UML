export type Column = {
  name: string;
  type: string;
  notNull: boolean;
  primaryKey: boolean;
  unique: boolean;
  references?: {
    table: string;
    columns: string[];
  };
};

export type ForeignKey = {
  name?: string;
  columns: string[];
  refTable: string;
  refColumns: string[];
  nullable: boolean;
  unique: boolean;
};

export type Table = {
  name: string;
  columns: Column[];
  primaryKey: string[];
  uniqueConstraints: string[][];
  foreignKeys: ForeignKey[];
};

export type Schema = {
  tables: Table[];
};

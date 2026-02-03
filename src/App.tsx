import { useMemo, useState } from "react";
import { parseSqlToSchema } from "./core/parseSql";
import { inferEdges, makeNodes } from "./core/diagram";
import { Diagram } from "./ui/Diagram";
import { sampleSql } from "./core/sample";

export default function App() {
  const [sql, setSql] = useState(sampleSql);
  const { nodes, edges, tables, error } = useMemo(() => {
    try {
      const schema = parseSqlToSchema(sql);
      const nodes = makeNodes(schema.tables);
      const edges = inferEdges(schema.tables);
      return { nodes, edges, tables: schema.tables, error: null as string | null };
    } catch (err) {
      return {
        nodes: [],
        edges: [],
        tables: [],
        error: err instanceof Error ? err.message : "Failed to parse SQL.",
      };
    }
  }, [sql]);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>Schema UML Builder</h1>
          <p>
            Paste your SQL DDL and instantly see a UML-style relationship
            diagram.
          </p>
        </div>
      </header>

      <main className="main">
        <section className="panel">
          <label className="label" htmlFor="sql-input">
            SQL DDL
          </label>
          <textarea
            id="sql-input"
            className="textarea"
            value={sql}
            onChange={(event) => setSql(event.target.value)}
            spellCheck={false}
          />
          {error ? <div className="error">{error}</div> : null}
          <div className="meta">
            <strong>Tables:</strong> {tables.length}
          </div>
        </section>

        <section className="diagram">
          <Diagram nodes={nodes} edges={edges} />
        </section>
      </main>
    </div>
  );
}

import { Document } from 'langchain/document';
import { readFileSync, readdirSync } from 'fs';
import { join, extname } from 'path';

export function loadMarkdownDocs(dir: string): Document[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const docs: Document[] = [];
  for (const e of entries) {
    if (e.isFile() && extname(e.name) === '.md') {
      const filepath = join(dir, e.name);
      const text = readFileSync(filepath, 'utf8');
      docs.push(new Document({ pageContent: text, metadata: { source: filepath } }));
    }
  }
  return docs;
}



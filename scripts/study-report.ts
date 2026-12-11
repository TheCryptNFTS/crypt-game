import { DatabaseSync } from "node:sqlite";
import { report } from "../server/study";
const db = new DatabaseSync(
  (process.env.CRYPT_DATA || "server/.data") + "/crypt.sqlite",
  { readOnly: true },
);
console.log(
  JSON.stringify(
    report(db.prepare("SELECT * FROM study").all() as any),
    null,
    2,
  ),
);
db.close();

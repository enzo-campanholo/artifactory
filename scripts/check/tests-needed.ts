import { appendFileSync } from "node:fs";
import { testsVerdictSince } from "./changes-since.ts";

// Tells CI whether the tests need to run, given the last commit that passed there, if any, and passes
// that commit on to them.
const [lastPassed = ""] = process.argv.slice(2);
const { affected, reason } =
  lastPassed === ""
    ? { affected: true, reason: "no passing run on this branch to compare with" }
    : await testsVerdictSince(process.cwd(), lastPassed);
console.log(`${affected ? "The tests run" : "The tests are skipped"}: ${reason}`);
if (process.env.GITHUB_OUTPUT !== undefined) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `needed=${String(affected)}\nlast-passed=${lastPassed}\n`,
  );
}

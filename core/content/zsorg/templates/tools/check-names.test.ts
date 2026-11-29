import { describe, expect, it } from "vitest";
import { checkNames } from "./check-names";

function file(path: string, text: string) {
  return { path, text };
}

describe("checkNames", () => {
  it("accepts names that mirror their path", () => {
    const problems = checkNames([
      file(
        "client/src/components/auth/sign-in/form.tsx",
        "export function AuthSignInForm() {}\nexport type AuthSignInFormProps = {};\n",
      ),
      file("client/admin/src/components/device/list.tsx", "export function DeviceList() {}\n"),
      file(
        "client/src/state/user/index.ts",
        "export const $user = atom();\nexport function useUser() {}\nexport function getUserLabel() {}\n",
      ),
      file("client/src/state/user/dialog.ts", "export const $userDialogOpen = atom(false);\n"),
      file(
        "server/src/services/stripe-billing/feature-plans.ts",
        "export function createStripeBillingFeaturePlansService() {}\nexport type X = 1;\n",
      ),
      file("server/src/services/billing/index.ts", "export function createBillingService() {}\n"),
      file("server/src/services/index.ts", "export function createServices() {}\n"),
      file("server/src/repos/subscription.ts", "export function createSubscriptionRepo() {}\n"),
      file("core/src/lib/ai-agent/gate.ts", "export function createAiAgentGate() {}\n"),
      file("server/src/repos/test/subscription.ts", "export function createFakeThing() {}\n"),
      file("client/src/components/user/card.test.tsx", "export function whatever() {}\n"),
    ]);
    expect(problems).toEqual([]);
  });

  it("reports names that drop, add or reorder path segments", () => {
    const problems = checkNames([
      file("client/src/components/auth/sign-in/form.tsx", "export function SignInForm() {}\n"),
      file("client/src/state/user/index.ts", "const $me = atom();\nexport { $me as $currentUser };\n"),
      file("client/src/state/user/dialog.ts", "export function useDialog() {}\n"),
      file("server/src/services/billing/index.ts", "export async function createBilling() {}\n"),
      file("server/src/repos/subscription.ts", "export const createSubscriptionsRepo = 1;\n"),
      file("server/src/lib/ndjson/parser.ts", "export function createParser() {}\n"),
    ]);
    expect(problems.map((problem) => [problem.name, problem.expected])).toEqual([
      ["SignInForm", "AuthSignInForm…"],
      ["$currentUser", "$user…"],
      ["useDialog", "useUserDialog…"],
      ["createBilling", "createBillingService"],
      ["createSubscriptionsRepo", "createSubscriptionRepo"],
      ["createParser", "createNdjsonParser…"],
    ]);
  });

  it("reports grab-bag file and folder names once", () => {
    const problems = checkNames([
      file("client/src/ui/utils.ts", "export function cn() {}\n"),
      file("server/src/helpers/date.ts", "export function toDay() {}\n"),
      file("server/src/helpers/money.ts", "export function toCents() {}\n"),
      file("core/src/invoice/commonplace.ts", "export function x() {}\n"),
    ]);
    expect(problems.map((problem) => [problem.path, problem.rule])).toEqual([
      ["client/src/ui/utils.ts", "MOD-8"],
      ["server/src/helpers", "MOD-8"],
    ]);
  });
});

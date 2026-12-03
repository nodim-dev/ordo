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
      file("server/src/repos/subscription.fake.ts", "export function createFakeSubscriptionRepo() {}\n"),
      file("core/src/subscription/entity.fixture.ts", "export function buildSubscription() {}\n"),
      file("client/src/components/user/card.fixture.tsx", "export function buildUserCardProps() {}\n"),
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
      ["client/src/ui/utils.ts", "MODULE-8"],
      ["server/src/helpers", "MODULE-8"],
    ]);
  });

  it("skips a rule the file deviates from, with a reason", () => {
    const problems = checkNames([
      file("client/src/ui/utils.ts", "// ordo-ignore MODULE-8: shadcn's cn()\nexport function cn() {}\n"),
      file("client/src/state/theme/index.ts", "// ordo-ignore MODULE-4: legacy\nexport const $mode = atom();\n"),
      file("client/src/lib/helpers.ts", "// ordo-ignore MODULE-8:\nexport function x() {}\n"),
      file("client/src/helpers/date.ts", "// ordo-ignore MODULE-8: dates\nexport function x() {}\n"),
      file("client/src/state/user/index.ts", "// ordo-ignore MODULE-8: wrong rule\nexport const $me = atom();\n"),
      file("client/src/state/team/index.ts", "// ordo-ignore CLIENT-5: other check\nexport const $crew = atom();\n"),
    ]);
    expect(problems.map((problem) => [problem.path, problem.name, problem.rule])).toEqual([
      ["client/src/lib/helpers.ts", "helpers", "MODULE-8"],
      ["client/src/helpers", "helpers", "MODULE-8"],
      ["client/src/state/user/index.ts", "$me", "MODULE-4"],
      ["client/src/state/team/index.ts", "$crew", "MODULE-4"],
    ]);
  });

  it("reports fakes and fixtures without their role prefix", () => {
    const problems = checkNames([
      file("server/src/repos/subscription.fake.ts", "export function createSubscriptionRepo() {}\n"),
      file("core/src/subscription/entity.fixture.ts", "export const subscription = {};\n"),
      file("client/src/state/user/index.fake.ts", "export const $user = atom();\n"),
      file("core/src/plan/entity.fixture.ts", "// ordo-ignore TEST-6: shared seed data\nexport const plans = [];\n"),
    ]);
    expect(problems.map((problem) => [problem.name, problem.expected, problem.rule])).toEqual([
      ["createSubscriptionRepo", "createFake…", "TEST-6"],
      ["subscription", "build…", "TEST-6"],
      ["$user", "createFake…", "TEST-6"],
    ]);
  });
});

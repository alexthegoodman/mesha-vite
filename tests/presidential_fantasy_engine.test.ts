import { describe, expect, it } from "vitest";
import {
    DIFFICULTIES,
    advanceWeek,
    createInitialGameState,
    executeAdvisorAction,
    resolveCrisisOption,
} from "../src/games/presidential-fantasy/gameState";

describe("Presidential Fantasy Phase 1 Engine", () => {
    it("applies distinct difficulty starting parameters and action budgets", () => {
        const sandbox = createInitialGameState("sandbox", 42);
        const realism = createInitialGameState("realism", 42);

        expect(sandbox.maxActionsPerWeek).toBe(DIFFICULTIES.sandbox.actionsPerWeek);
        expect(realism.maxActionsPerWeek).toBe(DIFFICULTIES.realism.actionsPerWeek);
        expect(sandbox.vitals.intelConfidence).toBeGreaterThan(realism.vitals.intelConfidence);
        expect(sandbox.vitals.markets).toBeGreaterThan(realism.vitals.markets);
        expect(sandbox.activeCrises.length).toBeGreaterThan(0);
    });

    it("is deterministic for the same seed and varies for different seeds", () => {
        const a1 = createInitialGameState("standard", 1001);
        const a2 = createInitialGameState("standard", 1001);
        const b = createInitialGameState("standard", 9999);

        expect(a1.activeCrises.map((c) => c.id)).toEqual(a2.activeCrises.map((c) => c.id));
        expect(a1.vitals).toEqual(a2.vitals);

        // At least one of starting vitals or crises differs across distant seeds
        const differs =
            a1.activeCrises.map((c) => c.id).join(",") !== b.activeCrises.map((c) => c.id).join(",") ||
            a1.vitals.approval !== b.vitals.approval ||
            a1.vitals.congress !== b.vitals.congress;
        expect(differs).toBe(true);
    });

    it("resolves crisis options, consumes actions, and advances weeks cleanly", () => {
        const state = createInitialGameState("standard", 777);
        const firstCrisis = state.activeCrises[0];
        const firstOpt = firstCrisis.options[0];
        const initialActions = state.actionsRemaining;

        const res = resolveCrisisOption(state, firstCrisis.id, firstOpt.id);
        expect(res).not.toBeNull();
        expect(state.actionsRemaining).toBe(initialActions - 1);
        expect(firstCrisis.resolvedOptionId).toBe(firstOpt.id);
        expect(state.headlines.length).toBeGreaterThanOrEqual(2);

        advanceWeek(state);
        expect(state.week).toBe(2);
        expect(state.actionsRemaining).toBe(state.maxActionsPerWeek);
        expect(state.activeCrises.length).toBeGreaterThanOrEqual(1);
    });

    it("executes advisor phone actions and enforces authority requirements", () => {
        const state = createInitialGameState("standard", 555);
        // Purge requires authority 35+; standard starts at 25
        const blocked = executeAdvisorAction(state, "cos-purge-loyalists");
        expect(blocked.ok).toBe(false);

        const cia = executeAdvisorAction(state, "cia-recon");
        expect(cia.ok).toBe(true);
        expect(state.usedAdvisorActionsThisWeek).toContain("cia-recon");

        // Cannot repeat the same advisor action twice in the same week
        const repeat = executeAdvisorAction(state, "cia-recon");
        expect(repeat.ok).toBe(false);
    });
});

import {
    estimateOperation,
    launchOperation,
    performCountryDiplomacy,
} from "../src/games/presidential-fantasy/gameState";

describe("Presidential Fantasy Phase 2 Operations & Countries", () => {
    it("seeds countries and estimates 3-axis operations with fog-of-war bounds", () => {
        const state = createInitialGameState("standard", 2026);
        const mexico = state.countries.find((c) => c.id === "mexico");
        expect(mexico).toBeDefined();
        expect(mexico!.theaters.length).toBe(3);

        const est = estimateOperation(
            state,
            "mexico",
            mexico!.theaters[0].id,
            "precision",
            "pretext",
        );
        expect(est).not.toBeNull();
        expect(est!.displayMin).toBeLessThanOrEqual(est!.displayMax);
        expect(est!.durationWeeks).toBe(2);
    });

    it("launches an operation against Mexico, triggers a Week 1 counter-move, and resolves on completion", () => {
        const state = createInitialGameState("sandbox", 31415);
        const mexico = state.countries.find((c) => c.id === "mexico")!;

        const launch = launchOperation(state, {
            countryId: "mexico",
            whereId: "baja-pacific",
            howId: "precision",
            whenId: "pretext",
        });
        expect(launch.ok).toBe(true);
        expect(state.activeOperations.length).toBe(1);
        expect(mexico.status).toBe("contested");

        // Advance Week 1 -> Mexico executes realistic counter-move
        advanceWeek(state);
        const opAfterW1 = state.activeOperations[0];
        expect(opAfterW1.weeksElapsed).toBe(1);
        expect(opAfterW1.status).toBe("in_progress");
        expect(opAfterW1.phaseNotes.length).toBeGreaterThanOrEqual(2);

        // Advance Week 2 -> Operation reaches final resolution
        advanceWeek(state);
        expect(opAfterW1.weeksElapsed).toBe(2);
        expect(["succeeded", "stalemate", "repelled"]).toContain(opAfterW1.status);
    });

    it("supports diplomatic outreach, sanctions, and covert destabilization", () => {
        const state = createInitialGameState("standard", 888);
        const res = performCountryDiplomacy(state, "mexico", "sanctions");
        expect(res.ok).toBe(true);
        const mexico = state.countries.find((c) => c.id === "mexico")!;
        expect(mexico.status).toBe("sanctioned");
    });
});

import {
    canEndWeek,
    recordPhoneCall,
    resolveOfficeVisitor,
    tryAdvanceWeek,
} from "../src/games/presidential-fantasy/gameState";

describe("Presidential Fantasy Visitors & Call Requirement", () => {
    it("blocks ending the week until at least one phone call is made", () => {
        const state = createInitialGameState("standard", 4242);
        expect(state.callsMadeThisWeek).toBe(0);
        expect(canEndWeek(state).allowed).toBe(false);

        const blocked = tryAdvanceWeek(state);
        expect(blocked.ok).toBe(false);
        expect(state.week).toBe(1);

        recordPhoneCall(state, "chief-of-staff");
        expect(canEndWeek(state).allowed).toBe(true);

        const advanced = tryAdvanceWeek(state);
        expect(advanced.ok).toBe(true);
        expect(state.week).toBe(2);
        expect(state.callsMadeThisWeek).toBe(0);
    });

    it("spawns an Oval Office visitor on Week 1 and resolves dialogue choices", () => {
        const state = createInitialGameState("standard", 4242);
        expect(state.officeVisitor).not.toBeNull();
        const visitor = state.officeVisitor!;
        const opt = visitor.options[0];

        const res = resolveOfficeVisitor(state, opt.id);
        expect(res.ok).toBe(true);
        expect(visitor.resolvedOptionId).toBe(opt.id);
    });
});

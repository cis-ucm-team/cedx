<script lang="ts">
    const gradeMinimum = {
        'A+': 95, A: 90, 'A-': 85,
        'B+': 80, B: 75, 'B-': 70,
        'C+': 65, C: 60, D: 50, E: 0
    } as const;
    const gradeScale = Object.entries(gradeMinimum).sort(([, first], [, second]) => second - first);

    type Grade = keyof typeof gradeMinimum;
    let gradeTarget = $state<Grade | ''>('');

    type Assessment = {
        name: string;
        weight: number;
        score: number;
        originalScore: number;
        inputValue: string;
        invalid?: boolean;
        locked?: boolean;
        pinned?: boolean;
    };

    let assessments = $state<Assessment[]>([
        { name: 'Assignment 1', weight: 20, score: 90, originalScore: 90, inputValue: '90', locked: true },
        { name: 'Assignment 2', weight: 25, score: 75, originalScore: 75, inputValue: '75' },
        { name: 'Assignment 3', weight: 20, score: 80, originalScore: 80, inputValue: '80' },
        { name: 'Final Exam', weight: 35, score: 70, originalScore: 70, inputValue: '70' }
    ]);

    let estimatedScore = $derived(
        assessments.reduce((total, assessment) => total + assessment.weight * assessment.score / 100, 0)
    );
    let estimatedGrade = $derived(
        gradeScale.find(([, minimum]) => estimatedScore >= minimum)?.[0] ?? 'E'
    );
    let targetAverage = $derived.by(() => {
        if (!gradeTarget) return null;

        const fixedPoints = assessments
            .filter((assessment) => assessment.locked || assessment.pinned)
            .reduce((total, assessment) => total + assessment.weight * assessment.score / 100, 0);
        const availableWeight = assessments
            .filter((assessment) => !assessment.locked && !assessment.pinned)
            .reduce((total, assessment) => total + assessment.weight / 100, 0);

        if (availableWeight === 0) {
            return fixedPoints >= gradeMinimum[gradeTarget] ? 0 : Number.POSITIVE_INFINITY;
        }

        return (gradeMinimum[gradeTarget] - fixedPoints) / availableWeight;
    });

    function togglePin(assessment: Assessment) {
        assessment.pinned = !assessment.pinned;
    }

    function updateScore(value: string, assessment: Assessment) {
        assessment.inputValue = value;
        const score = Number(value);
        assessment.invalid = value.trim() === '' || !Number.isFinite(score) || score < 0 || score > 100;

        if (!assessment.invalid) {
            assessment.score = score;
        }
    }

    function resetSimulation() {
        for (const assessment of assessments) {
            assessment.score = assessment.originalScore;
            assessment.inputValue = String(assessment.originalScore);
            assessment.invalid = false;
            assessment.pinned = false;
        }
    }
</script>

<style>
    .score-input {
        appearance: textfield;
        -moz-appearance: textfield;
    }

    .score-input::-webkit-inner-spin-button,
    .score-input::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
    }
</style>

<section aria-label="Final score and grading simulation" class="overflow-hidden rounded-md bg-[#595959] text-white">
    <header class="flex items-center gap-2 bg-orange-500 px-4 py-2.5 text-xs font-semibold">
        <span class="material-symbols-outlined text-base" aria-hidden="true">school</span>
        <h2>Final Score &amp; Grading Simulation</h2>
    </header>

    <div class="space-y-4 p-5">
        <div class="grid grid-cols-[minmax(7rem,0.8fr)_minmax(0,1.8fr)] items-center gap-x-3 gap-y-3 text-xs">
            <label for="active-period">Active Period</label>
            <select id="active-period" class="min-w-0 rounded border border-[#777] bg-[#505050] px-2 py-1.5">
                <option>2025-1 (Odd)</option>
                <option>2025-2 (Even)</option>
            </select>

            <label for="subject">Subject</label>
            <select id="subject" class="min-w-0 rounded border border-[#777] bg-[#505050] px-2 py-1.5">
                <option>IMT02203502 - Computer Graphics</option>
                <option>IMT02203503 - Human Computer Interaction</option>
            </select>

            <label for="grade-target">Grade Target (optional)</label>
            <select id="grade-target" bind:value={gradeTarget} class="min-w-0 rounded border border-[#777] bg-[#505050] px-2 py-1.5">
                <option value="">None (optional)</option>
                {#each Object.keys(gradeMinimum) as grade}
                <option value={grade}>{grade}</option>
                {/each}
            </select>
        </div>

        {#if gradeTarget}
            <p aria-live="polite" class="rounded bg-[#505050] px-3 py-2 text-xs">
                {#if targetAverage === null || !Number.isFinite(targetAverage)}
                    The {gradeTarget} target cannot be reached with the remaining scores locked or pinned.
                {:else if targetAverage <= 0}
                    The {gradeTarget} target is already reached.
                {:else if targetAverage > 100}
                    The {gradeTarget} target requires an average above 100 on the remaining scores.
                {:else}
                    Average needed across remaining scores for {gradeTarget}: <strong>{targetAverage.toFixed(2)}</strong>
                {/if}
            </p>
        {/if}

        <div>
            <h3 class="border-b border-[#777] pb-2 text-xs font-semibold">Self Simulation</h3>
            <div class="mt-2 overflow-hidden rounded">
                <div class="grid grid-cols-[2rem_minmax(0,1fr)_3.5rem_5.5rem] items-center gap-2 bg-orange-500 px-3 py-3 text-[11px] font-semibold">
                    <span>Pin</span>
                    <span>Scoring Type</span>
                    <span>Weight</span>
                    <span>Score</span>
                </div>
                {#each assessments as assessment}
                    <div class="grid grid-cols-[2rem_minmax(0,1fr)_3.5rem_5.5rem] items-center gap-2 border-b border-[#777] bg-[#555] px-3 py-2 text-[11px] last:border-b-0">
                        {#if assessment.locked}
                            <span class="material-symbols-outlined text-xs text-[#ddd]" aria-label="Locked">lock</span>
                        {:else}
                            <button
                                type="button"
                                class="rounded p-1 text-[#ddd] hover:bg-[#666] focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-300 {assessment.pinned ? 'text-orange-300' : ''}"
                                aria-label="{assessment.pinned ? 'Unpin' : 'Pin'} {assessment.name} score"
                                aria-pressed={assessment.pinned ?? false}
                                title={assessment.pinned ? 'Unpin score' : 'Pin score'}
                                onclick={() => togglePin(assessment)}
                            >
                                <span class="material-symbols-outlined block text-xs" aria-hidden="true">push_pin</span>
                            </button>
                        {/if}
                        <span class="truncate">{assessment.name}</span>
                        <span>{assessment.weight}%</span>
                        <input
                            aria-label={`${assessment.name} score`}
                            aria-invalid={assessment.invalid ?? false}
                            title={assessment.invalid ? 'Score must be between 0 and 100' : undefined}
                            class="score-input min-w-0 rounded px-1.5 py-1.5 text-white outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-white {assessment.invalid ? 'border-2 border-solid border-red-500' : assessment.score !== assessment.originalScore ? 'border-2 border-dotted border-sky-400' : 'border border-[#666]'} {assessment.locked || assessment.pinned ? 'cursor-not-allowed bg-[#383838]' : 'bg-[#414141]'}"
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            readonly={assessment.locked || assessment.pinned}
                            value={assessment.inputValue}
                            oninput={(event) => updateScore(event.currentTarget.value, assessment)}
                        />
                    </div>
                {/each}
            </div>
        </div>

        <!-- Legend -->
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#ddd]">
            <span><span class="material-symbols-outlined mr-1 align-middle text-[11px]">lock</span>Uploaded by lecturer (locked)</span>
            <span><span class="material-symbols-outlined mr-1 align-middle text-[11px]">push_pin</span>Pinned by you</span>
            <span>Not pinned</span>
            <button
                type="button"
                class="ml-auto shrink-0 rounded px-2 py-1 text-white hover:bg-[#666] focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-300"
                onclick={resetSimulation}
            ><span class="material-symbols-outlined mr-1 align-middle text-[11px]">refresh</span>Reset Simulation</button>
        </div>

        <div class="grid grid-cols-2 gap-2">
            <div class="rounded bg-orange-500 px-3 py-2 text-center">
                <p class="text-[11px]">Estimated Final Score</p>
                <p class="text-xl font-semibold leading-tight">{estimatedScore.toFixed(2)}</p>
            </div>
            <div class="rounded bg-orange-500 px-3 py-2 text-center">
                <p class="text-[11px]">Estimated Grade</p>
                <p class="text-xl font-semibold leading-tight">{estimatedGrade}</p>
            </div>
        </div>
    </div>
</section>
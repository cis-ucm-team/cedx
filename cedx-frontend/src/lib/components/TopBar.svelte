<script lang="ts">
    import { goto } from "$app/navigation";
    import { fly } from "svelte/transition";

    let profileMenuOpen = $state(false);
    let signingOut = $state(false);
    let signOutError = $state("");

    async function signOut() {
        signingOut = true;
        signOutError = "";
        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin",
            });

            if (response.status === 401) {
                await goto("/");
                return;
            }
            if (!response.ok) {
                throw new Error("Could not sign out. Please try again.");
            }

            await goto("/");
        } catch (error) {
            signOutError = error instanceof Error ? error.message : "Could not sign out.";
        } finally {
            signingOut = false;
        }
    }
</script>

<nav aria-label="Top Bar" class="top-bar text-white flex justify-between px-20 py-7">
    <a href="/student_dashboard">
        <img src="/images/logo-csb-2.png" alt="UC Makassar" class="logo hidden h-14 invert brightness-0 md:block md:py-2" />
        <img src="/images/logo-mobile.png" alt="UC Makassar" class="logo block invert brightness-0 h-10 md:hidden" />
    </a>
    <div class='flex items-center gap-4'>
        <!-- Notification -->
        <span class="material-symbols-outlined">notifications</span>
        <!-- Color Palette -->
        <span class="material-symbols-outlined">palette</span>
        <!-- User Profile -->
        <div class="relative">
            <button
                type="button"
                aria-label="User Profile"
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                class="flex items-center gap-2"
                onclick={() => {
                    profileMenuOpen = !profileMenuOpen;
                    signOutError = "";
                }}
                onkeydown={(event) => {
                    if (event.key === "Escape") profileMenuOpen = false;
                }}
            >
                <span class="material-symbols-outlined">person</span>
            </button>
            {#if profileMenuOpen}
                <div
                transition:fly={{ y: -10, duration: 200 }}
                    role="menu"
                    aria-label="User profile"
                    class="absolute right-0 z-10 mt-2 min-w-40 rounded-md border border-white/20 bg-zinc-800/70 p-2 shadow-lg"
                >
                    {#if signOutError}
                        <p role="alert" class="px-3 py-2 text-sm text-red-300">{signOutError}</p>
                    {/if}
                    <button
                        type="button"
                        role="menuitem"
                        class="w-full rounded px-3 py-2 text-left hover:bg-zinc-800 disabled:opacity-60"
                        disabled={signingOut}
                        onclick={signOut}
                    >
                        {signingOut ? "Signing out..." : "Sign out"}
                    </button>
                </div>
            {/if}
        </div>
    </div>
</nav>


<script lang="ts">
    import { goto } from "$app/navigation";
    import "../app.css";

    let identifier = $state("");
    let password = $state("");
    let errorMessage = $state("");
    let isSubmitting = $state(false);

    async function login(event: SubmitEvent) {
        event.preventDefault();
        const form = event.target as HTMLFormElement;
        const formData = new FormData(form);
        const identifier = String(formData.get("identifier") ?? "");
        const password = formData.get("password") as string;
        errorMessage = "";
        isSubmitting = true;

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "same-origin",
                body: JSON.stringify({ identifier, password }),
            });

            if (response.ok) {
                const result = await response.json() as {
                    user: { role: string };
                };
                if (result.user.role === "superadmin") {
                    await goto("/admin");
                } else if (result.user.role === "student") {
                    await goto("/student_dashboard");
                } else {
                    await goto("/booking_list");
                }
            } else {
                const result = await response.json() as { message?: string | string[] };
                errorMessage = Array.isArray(result.message)
                    ? result.message.join(", ")
                    : result.message ?? "Sign-in failed. Check your credentials.";
            }
        } catch (error) {
            errorMessage = error instanceof Error
                ? error.message
                : "Could not connect to the server.";
        } finally {
            isSubmitting = false;
        }
    }
</script>
    

<svelte:head>
    <title>Ciputra Education digital eXperience</title>
    <meta name="description" content="Login to CEdX" />
</svelte:head>

<main class="bg-zinc-800 min-h-screen flex flex-col items-center justify-center selection:bg-orange-500 selection:text-white">
    <img src="/images/logo-csb-2.png" alt="UC Makassar" class="logo hidden h-14 invert brightness-0 md:block md:py-2" />
    <img src="/images/logo-mobile.png" alt="UC Makassar" class="logo block invert brightness-0 h-10 md:hidden" />
    <h1 class="mb-2 text-3xl font-bold text-white">Welcome to CEdX</h1>
    <form class="flex w-[min(90vw,24rem)] flex-col items-stretch justify-center gap-4 rounded bg-zinc-900 p-10 shadow-lg" onsubmit={login}>
        <label class="sr-only" for="identifier">Email or username</label>
        <input bind:value={identifier} id="identifier" name="identifier" type="text" placeholder="Email or username" autocomplete="username" required class="rounded bg-zinc-700 p-2 text-white" />
        <label class="sr-only" for="password">Password</label>
        <input bind:value={password} id="password" name="password" type="password" placeholder="Password" autocomplete="current-password" required class="rounded bg-zinc-700 p-2 text-white" />
        <p class="text-sm text-zinc-400 text-center">Use your CedX credentials to sign in.</p>
        {#if errorMessage}
            <p class="text-sm text-red-300" role="alert">{errorMessage}</p>
        {/if}
        <button type="submit" disabled={isSubmitting}
        class="w-full rounded bg-orange-500 p-2 font-semibold text-white hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
    </form>
</main> 
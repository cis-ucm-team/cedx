<script lang="ts">
    import "../../app.css";
    import { fly } from "svelte/transition";

    let open = $state(false);
</script>

<svelte:head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=assignment_turned_in,calendar_month,local_library,lock,notifications,palette,person,push_pin,receipt_long,refresh,school,menu" />
</svelte:head>

<details bind:open={open} class="group relative">
    <summary
        aria-label="Dashboard shortcuts"
        class="flex h-10 w-10 cursor-pointer list-none items-center justify-center round 
        bg-zinc-800 text-white transition hover:bg-zinc-700 
        focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 
        focus-visible:outline-sky-400 [&::-webkit-details-marker]:hidden"
    >
        <span class="material-symbols-outlined">menu</span>
    </summary>

    {#if open}
        <nav
            transition:fly={{ y: -10, duration: 160 }}
            aria-label="Dashboard shortcuts"
            class="absolute left-0 z-10 mt-2 w-48 select-none rounded-lg border border-white/20 bg-zinc-800/70 p-2 text-sm text-white shadow-xl backdrop-blur-md"
        >
            <a
                href="/student_dashboard"
                class="block rounded-md px-3 py-2 transition hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none"
            >
                Dashboard
            </a>
            <a
                href="/booking_list"
                class="block rounded-md px-3 py-2 transition hover:bg-white/10 focus-visible:bg-white/10 focus-visible:outline-none"
            >
                Booking list
            </a>
        </nav>
    {/if}
</details>
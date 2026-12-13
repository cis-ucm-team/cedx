<script lang="ts">
  import MenuButton from "#lib/components/MenuButton.svelte";
    import "../../app.css";
    import BookingWindow from "../../lib/components/BookingWindow.svelte";
    import TopBar from "../../lib/components/TopBar.svelte";
</script>

<main class="bg-[#171717] min-h-screen selection:bg-orange-500 selection:text-white">
<TopBar />
<MenuButton />
<BookingWindow />
</main>

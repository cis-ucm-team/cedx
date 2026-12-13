<script lang="ts">
    import { onMount } from "svelte";
    import { goto } from "$app/navigation";
    import "../../app.css";

    type Role = "student" | "staff" | "admin" | "superadmin";
    type RoomOption = { id: string; name: string; bookingCount?: number };
    type Booking = {
        id: string;
        roomId: string;
        roomName: string;
        date: string;
        startTime: string;
        endTime: string;
        title: string;
        status: "booked" | "cancelled";
    };
    type BookingForm = {
        roomId: string;
        startTime: string;
        endTime: string;
        title: string;
    };

    let role = $state<Role | null>(null);
    let rooms = $state<RoomOption[]>([]);
    let availableRooms = $state<RoomOption[]>([]);
    let bookings = $state<Booking[]>([]);
    let selectedRoomId = $state("");
    let selectedDate = $state(localDate());
    let hasSearched = $state(false);
    let loading = $state(true);
    let loadingRooms = $state(false);
    let loadingSchedule = $state(false);
    let errorMessage = $state("");
    let modalError = $state("");
    let isSaving = $state(false);
    let bookingToEdit = $state<Booking | null>(null);
    let showBookingForm = $state(false);
    let bookingForm = $state<BookingForm>({
        roomId: "",
        startTime: "",
        endTime: "",
        title: "",
    });

    const canManage = $derived(
        role === "staff" || role === "admin" || role === "superadmin",
    );

    function localDate(): string {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    async function api<T>(url: string, init?: RequestInit): Promise<T> {
        const response = await fetch(url, {
            credentials: "same-origin",
            ...init,
        });
        if (!response.ok) {
            const result = await response.json() as { message?: string | string[] };
            const message = Array.isArray(result.message)
                ? result.message.join(", ")
                : result.message ?? `Request failed (${response.status})`;
            const error = new Error(message);
            Object.assign(error, { status: response.status });
            throw error;
        }
        return await response.json() as T;
    }

    function isUnauthorized(error: unknown): boolean {
        return error instanceof Error && "status" in error &&
            (error as Error & { status: number }).status === 401;
    }

    async function loadPage(): Promise<void> {
        loading = true;
        errorMessage = "";
        try {
            const session = await api<{ user: { role: Role } }>("/api/auth/session");
            role = session.user.role;
            if (canManage) await loadRooms();
        } catch (error) {
            if (isUnauthorized(error)) {
                await goto("/");
                return;
            }
            errorMessage = error instanceof Error ? error.message : "Could not load bookings.";
        } finally {
            loading = false;
        }
    }

    async function loadRooms(): Promise<void> {
        selectedRoomId = "";
        bookings = [];
        hasSearched = false;
        if (!selectedDate) {
            rooms = [];
            return;
        }
        loadingRooms = true;
        errorMessage = "";
        try {
            const query = new URLSearchParams({ date: selectedDate });
            rooms = await api<RoomOption[]>(`/api/bookings/rooms?${query}`);
        } catch (error) {
            errorMessage = error instanceof Error ? error.message : "Could not load rooms.";
        } finally {
            loadingRooms = false;
        }
    }

    async function searchSchedule(): Promise<void> {
        errorMessage = "";
        hasSearched = true;
        bookings = [];
        if (!selectedRoomId) return;
        loadingSchedule = true;
        try {
            const query = new URLSearchParams({
                roomId: selectedRoomId,
                date: selectedDate,
            });
            bookings = await api<Booking[]>(`/api/bookings/schedule?${query}`);
        } catch (error) {
            errorMessage = error instanceof Error ? error.message : "Could not load the schedule.";
        } finally {
            loadingSchedule = false;
        }
    }

    async function openCreateForm(): Promise<void> {
        modalError = "";
        bookingToEdit = null;
        bookingForm = {
            roomId: "",
            startTime: "",
            endTime: "",
            title: "",
        };
        try {
            availableRooms = await api<RoomOption[]>("/api/bookings/rooms/available");
            if (availableRooms.length === 0) {
                errorMessage = "There are no active rooms available for booking.";
                return;
            }
            bookingForm.roomId = availableRooms[0].id;
            showBookingForm = true;
        } catch (error) {
            errorMessage = error instanceof Error ? error.message : "Could not load rooms.";
        }
    }

    async function openEditForm(booking: Booking): Promise<void> {
        errorMessage = "";
        try {
            availableRooms = await api<RoomOption[]>("/api/bookings/rooms/available");
        } catch (error) {
            errorMessage = error instanceof Error ? error.message : "Could not load rooms.";
            return;
        }
        bookingToEdit = booking;
        bookingForm = {
            roomId: booking.roomId,
            startTime: booking.startTime,
            endTime: booking.endTime,
            title: booking.title,
        };
        showBookingForm = true;
        modalError = "";
    }

    async function saveBooking(event: SubmitEvent): Promise<void> {
        event.preventDefault();
        if (isSaving) return;
        isSaving = true;
        modalError = "";
        const payload = {
            roomId: bookingForm.roomId,
            date: selectedDate,
            startTime: bookingForm.startTime,
            endTime: bookingForm.endTime,
            title: bookingForm.title,
        };
        try {
            if (bookingToEdit) {
                await api<Booking>(`/api/bookings/${bookingToEdit.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
            } else {
                await api<Booking>("/api/bookings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
            }
            selectedRoomId = bookingForm.roomId;
            showBookingForm = false;
            await loadRooms();
            selectedRoomId = bookingForm.roomId;
            await searchSchedule();
        } catch (error) {
            modalError = error instanceof Error ? error.message : "Could not save this booking.";
        } finally {
            isSaving = false;
        }
    }

    async function cancelBooking(booking: Booking): Promise<void> {
        if (!window.confirm(`Cancel "${booking.title}"?`)) return;
        errorMessage = "";
        try {
            await api<Booking>(`/api/bookings/${booking.id}/cancel`, {
                method: "PATCH",
            });
            await loadRooms();
            selectedRoomId = booking.roomId;
            await searchSchedule();
        } catch (error) {
            errorMessage = error instanceof Error ? error.message : "Could not cancel this booking.";
        }
    }

    function formatDate(date: string): string {
        return new Intl.DateTimeFormat(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "UTC",
        }).format(new Date(`${date}T00:00:00Z`));
    }

    onMount(loadPage);
</script>

<svelte:head>
    <title>Booking List | CEdX</title>
</svelte:head>

{#if loading}
    <section class="mx-auto max-w-[1600px] rounded-xl border border-zinc-300 bg-white p-8 text-center text-zinc-600">
        Loading booking information...
    </section>
{:else if role === null}
    <section class="mx-auto max-w-[1600px] rounded-xl border border-red-300 bg-white p-8 text-center text-red-800" role="alert">
        {errorMessage || "Could not verify your access to room bookings."}
    </section>
{:else if !canManage}
    <section class="mx-auto max-w-[1600px] rounded-xl bg-zinc-800 p-8 text-center">
        <h1 class="text-xl font-bold text-red-500">Access restricted</h1>
        <p class="mt-2 text-zinc-200">Room bookings are only available to staff and admins.</p>
        <a href="/student_dashboard" class="mt-4 inline-block font-semibold text-orange-700 underline">
            Return to dashboard
        </a>
    </section>
{:else}
    <section class="mx-auto max-w-[1600px] overflow-hidden rounded-xl border border-zinc-300 bg-zinc-700 shadow-sm">
        <header class="flex items-center justify-between bg-orange-500 px-5 py-4">
            <h1 class="flex items-center gap-3 text-lg font-bold text-[#ebebeb]">
                <span aria-hidden="true">▣</span>
                Booking List
            </h1>
            <span class="rounded-full border border-zinc-400 bg-white px-3 py-1 text-xs font-semibold">
                {#if canManage}Booking manager{:else}View only{/if}
            </span>
        </header>

        <div class="grid min-h-[620px] grid-cols-1 gap-6 p-5 lg:grid-cols-[minmax(230px,340px)_1fr]">
            <aside class="space-y-4">
                <label class="block text-sm font-semibold text-[#ebebeb]" for="item-type">
                    Item type
                    <span id="item-type" class="mt-2 flex items-center justify-between rounded 
                    border border-zinc-600 bg-zinc-500 px-3 py-2 font-normal text-[#ebebeb]">
                        Room <span class="text-xs">Fixed</span>
                    </span>
                </label>

                <label class="block text-sm font-semibold" for="room">
                    Room
                    <select
                        id="room"
                        bind:value={selectedRoomId}
                        disabled={loadingRooms || rooms.length === 0}
                        class="mt-2 block w-full rounded border border-zinc-400 bg-white px-3 py-2 font-normal disabled:bg-zinc-100"
                    >
                        {#if loadingRooms}
                            <option value="">Loading rooms...</option>
                        {:else if rooms.length === 0}
                            <option value="">No booked rooms</option>
                        {:else}
                            <option value="">Select a booked room</option>
                            {#each rooms as room (room.id)}
                                <option value={room.id}>
                                    {room.name} ({room.bookingCount} {room.bookingCount === 1 ? "booking" : "bookings"})
                                </option>
                            {/each}
                        {/if}
                    </select>
                </label>

                <label class="block text-sm font-semibold" for="date">
                    Date
                    <input
                        id="date"
                        type="date"
                        bind:value={selectedDate}
                        onchange={loadRooms}
                        class="mt-2 block w-full rounded border border-zinc-400 bg-white px-3 py-2 font-normal"
                    />
                </label>

                <div class="flex justify-end">
                    <button
                        type="button"
                        onclick={searchSchedule}
                        disabled={!selectedDate || loadingRooms || loadingSchedule}
                        class="rounded border border-zinc-500 bg-zinc-100 px-4 py-2 text-sm font-semibold hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loadingSchedule ? "Searching..." : "⌕ Search"}
                    </button>
                </div>
                {#if canManage}
                    <button
                        type="button"
                        onclick={openCreateForm}
                        class="w-full rounded bg-zinc-800 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
                    >
                        + Add booking
                    </button>
                {/if}
                {#if errorMessage}
                    <p class="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800" role="alert">
                        {errorMessage}
                    </p>
                {/if}
            </aside>

            <section class="flex min-h-[500px] flex-col rounded-lg border border-zinc-300 bg-zinc-400 p-4 sm:p-6" aria-live="polite">
                {#if !hasSearched}
                    <div class="m-auto max-w-md text-center">
                        <div class="mb-3 text-3xl text-[#ebebeb]" aria-hidden="true">←</div>
                        <h2 class="text-xl font-bold text-white">Search for room bookings</h2>
                        <p class="mt-2 text-sm text-zinc-300">Choose a booked room and a date, then select Search.</p>
                    </div>
                {:else if rooms.length === 0}
                    <div class="m-auto max-w-md text-center">
                        <div class="mb-3 text-3xl text-[#ebebeb]" aria-hidden="true">▦</div>
                        <h2 class="text-xl font-bold">No booked rooms on this date</h2>
                        <p class="mt-2 text-sm text-zinc-600">Choose another date to see which rooms are booked.</p>
                    </div>
                {:else if !selectedRoomId}
                    <div class="m-auto max-w-md text-center">
                        <h2 class="text-xl font-bold">Choose a room</h2>
                        <p class="mt-2 text-sm text-zinc-600">Select a room from the list, then search to view its schedule.</p>
                    </div>
                {:else}
                    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 class="text-2xl font-bold">
                                {rooms.find((room) => room.id === selectedRoomId)?.name ?? "Room schedule"}
                            </h2>
                            <p class="text-sm text-zinc-600">Booking schedule · {formatDate(selectedDate)}</p>
                        </div>
                        <span class="rounded-full border border-zinc-300 bg-zinc-200 px-3 py-1 text-sm font-semibold">
                            {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
                        </span>
                    </div>

                    {#if bookings.length === 0}
                        <p class="m-auto text-center text-zinc-600">No bookings found for this room and date.</p>
                    {:else}
                        <div class="overflow-x-auto rounded border border-zinc-300 bg-white">
                            <table class="w-full min-w-[640px] border-collapse text-left text-sm">
                                <thead class="bg-zinc-200 text-zinc-600">
                                    <tr>
                                        <th class="px-4 py-3 font-semibold">Time</th>
                                        <th class="px-4 py-3 font-semibold">Room</th>
                                        <th class="px-4 py-3 font-semibold">Booking</th>
                                        <th class="px-4 py-3 font-semibold">Status</th>
                                        {#if canManage}<th class="px-4 py-3 font-semibold">Actions</th>{/if}
                                    </tr>
                                </thead>
                                <tbody>
                                    {#each bookings as booking (booking.id)}
                                        <tr class="border-t border-zinc-300">
                                            <td class="whitespace-nowrap px-4 py-4">{booking.startTime}–{booking.endTime}</td>
                                            <td class="px-4 py-4">{booking.roomName}</td>
                                            <td class="px-4 py-4">{booking.title}</td>
                                            <td class="px-4 py-4">
                                                <span class:cancelled={booking.status === "cancelled"} class="rounded-full border border-zinc-300 bg-zinc-100 px-3 py-1 text-xs font-semibold">
                                                    {booking.status === "booked" ? "✓ Booked" : "Cancelled"}
                                                </span>
                                            </td>
                                            {#if canManage}
                                                <td class="whitespace-nowrap px-4 py-4">
                                                    {#if booking.status === "booked"}
                                                        <button type="button" onclick={() => openEditForm(booking)} class="mr-3 font-semibold underline">Edit</button>
                                                        <button type="button" onclick={() => cancelBooking(booking)} class="font-semibold text-red-700 underline">Cancel</button>
                                                    {:else}
                                                        <span class="text-zinc-500">—</span>
                                                    {/if}
                                                </td>
                                            {/if}
                                        </tr>
                                    {/each}
                                </tbody>
                            </table>
                        </div>
                    {/if}
                    {#if !canManage}
                        <p class="mt-4 text-sm text-zinc-600">View only: you can see booking times, but you cannot create, edit, or cancel bookings.</p>
                    {/if}
                {/if}
            </section>
        </div>
    </section>

    {#if showBookingForm}
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
            <div role="dialog" aria-modal="true" aria-labelledby="booking-form-title" class="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
            <form onsubmit={saveBooking} class="space-y-4">
                <div class="flex items-start justify-between gap-4">
                    <div>
                        <h2 id="booking-form-title" class="text-xl font-bold bg-zinc-800 text-white p-2 rounded">{bookingToEdit ? "Edit booking" : "Add booking"}</h2>
                        <p class="mt-1 text-sm text-zinc-600">{formatDate(selectedDate)}</p>
                    </div>
                    <button type="button" onclick={() => showBookingForm = false} class="rounded px-2 py-1 text-xl hover:bg-zinc-100" aria-label="Close">×</button>
                </div>
                <label class="block text-sm font-semibold" for="booking-room">
                    Room
                    <select id="booking-room" bind:value={bookingForm.roomId} class="mt-1 block w-full rounded border border-zinc-400 px-3 py-2 font-normal">
                        {#each availableRooms as room (room.id)}
                            <option value={room.id}>{room.name}</option>
                        {/each}
                    </select>
                </label>
                <label class="block text-sm font-semibold" for="booking-title">
                    Booking title
                    <input id="booking-title" bind:value={bookingForm.title} maxlength="160" required class="mt-1 block w-full rounded border border-zinc-400 px-3 py-2 font-normal" />
                </label>
                <div class="grid grid-cols-2 gap-4">
                    <label class="block text-sm font-semibold" for="start-time">
                        Start time
                        <input id="start-time" type="time" bind:value={bookingForm.startTime} required class="mt-1 block w-full rounded border border-zinc-400 px-3 py-2 font-normal" />
                    </label>
                    <label class="block text-sm font-semibold" for="end-time">
                        End time
                        <input id="end-time" type="time" bind:value={bookingForm.endTime} required class="mt-1 block w-full rounded border border-zinc-400 px-3 py-2 font-normal" />
                    </label>
                </div>
                {#if modalError}
                    <p class="text-sm text-red-700" role="alert">{modalError}</p>
                {/if}
                <div class="flex justify-end gap-3 pt-2">
                    <button type="button" onclick={() => showBookingForm = false} class="rounded border border-zinc-400 px-4 py-2 text-sm font-semibold">Cancel</button>
                    <button type="submit" disabled={isSaving} class="rounded bg-zinc-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                        {isSaving ? "Saving..." : "Save booking"}
                    </button>
                </div>
            </form>
            </div>
        </div>
    {/if}
{/if}

<style>
    .cancelled {
        color: #71717a;
        text-decoration: line-through;
    }
</style>

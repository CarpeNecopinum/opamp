<script lang="ts">
	import { page } from '$app/state';
	import RatingSlider from '#lib/components/RatingSlider.svelte';
	import { hasSubmitted } from '#lib/submissionGuard.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const survey = $derived(data.survey);

	// Duplicate-submission guard: the token is stored hashed in localStorage on
	// submission; render nothing until the check resolved to avoid flashing.
	let checked = $state(false);
	let alreadySubmitted = $state(false);
	let proceedAnyway = $state(false);

	$effect(() => {
		const token = data.survey.token;
		checked = false;
		alreadySubmitted = false;
		proceedAnyway = false;
		hasSubmitted(token).then((submitted) => {
			alreadySubmitted = submitted;
			checked = true;
		});
	});

	// The browser cannot validate range sliders natively, so validate everything
	// here: mark unanswered required sliders invalid, then use the browser's
	// validity hooks — an invalid form is not submitted, so answers survive.
	function handleSubmit(event: SubmitEvent & { currentTarget: EventTarget & HTMLFormElement }) {
		const form = event.currentTarget;

		for (const slider of form.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
			slider.setCustomValidity(
				slider.hasAttribute('data-required') && !slider.hasAttribute('name')
					? 'Bitte bewerte diese Frage.'
					: ''
			);
		}

		if (!form.checkValidity()) {
			event.preventDefault();
			// `:invalid` also matches the enclosing fieldset — query controls only.
			const first = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(
				'input:invalid, textarea:invalid'
			);
			first?.focus();
			first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
			first?.reportValidity();
		}
	}
</script>

<svelte:head>
	<title>{survey.title} – opamp</title>
</svelte:head>

<main class="container" style="max-width: 640px">
	<h1>{survey.title}</h1>

	{#if survey.description}
		<p>{survey.description}</p>
	{/if}

	{#if data.closed}
		<div class="card">
			<p><span class="badge {survey.status}">{survey.status}</span></p>
			<p>Diese Umfrage nimmt derzeit keine Antworten entgegen.</p>
		</div>
	{:else if !checked}
		<!-- waiting for the duplicate check -->
	{:else if alreadySubmitted && !proceedAnyway}
		<div class="card">
			<p><strong>Mögliche doppelte Teilnahme</strong></p>
			<p>In diesem Browser wurde für diese Umfrage bereits eine Antwort abgegeben.</p>
			<p class="muted">
				Falls du nur versehentlich hier gelandet bist, schließe die Seite einfach wieder. Jede
				weitere Antwort wird als zusätzliche Teilnahme gezählt.
			</p>
			<button type="button" class="secondary" onclick={() => (proceedAnyway = true)}>
				Trotzdem teilnehmen
			</button>
		</div>
	{:else}
		<form method="POST" novalidate onsubmit={handleSubmit}>
			{#each data.questions as question (question.id)}
				<fieldset class="question">
					<legend>
						{question.position + 1}. {question.prompt}
						{#if !question.required}<span class="muted">(optional)</span>{/if}
					</legend>

					{#if question.type === 'agree_rating'}
						<RatingSlider
							name="answer_{question.id}"
							label="{question.position + 1}. {question.prompt}"
							required={question.required}
						/>
					{:else}
						<textarea name="answer_{question.id}" rows="4" required={question.required}></textarea>
					{/if}
				</fieldset>
			{/each}

			{#if page.form?.error}
				<p class="error-message">{page.form.error}</p>
			{/if}

			<button type="submit">Antworten absenden</button>
		</form>
	{/if}
</main>

<style>
	.question {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		padding: 0.75rem 1rem;
		margin-bottom: 1rem;
	}

	.question legend {
		font-weight: 600;
		padding: 0 0.4rem;
	}
</style>

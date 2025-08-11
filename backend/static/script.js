document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('analyzer-form');
    const submitButton = document.getElementById('submit-button');
    const resultsContainer = document.getElementById('results-container');
    const resultsContent = document.getElementById('results-content');
    const loadingSpinner = document.getElementById('loading-spinner');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        // Show loading state
        loadingSpinner.classList.remove('hidden');
        resultsContainer.classList.add('hidden');
        submitButton.disabled = true;
        submitButton.textContent = 'Menganalisis...';

        const formData = new FormData(form);

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                // Handle API errors (e.g., rate limit, missing file)
                throw new Error(data.error || 'Terjadi kesalahan pada server.');
            }

            renderResults(data);
            resultsContainer.classList.remove('hidden');

        } catch (error) {
            renderError(error.message);
            resultsContainer.classList.remove('hidden');
        } finally {
            // Hide loading state
            loadingSpinner.classList.add('hidden');
            submitButton.disabled = false;
            submitButton.textContent = 'Analisis Sekarang';
        }
    });

    function renderResults(data) {
        resultsContent.innerHTML = ''; // Clear previous results

        // Overall Score Card
        const scoreCard = document.createElement('div');
        scoreCard.className = 'result-card score-card';
        scoreCard.innerHTML = `<h3>Skor Keseluruhan: ${data.overall_score || 'N/A'} / 100</h3>`;
        resultsContent.appendChild(scoreCard);

        // Summary Card
        const summaryCard = createResultCard('Ringkasan', `<p>${data.summary || 'Tidak ada ringkasan.'}</p>`);
        resultsContent.appendChild(summaryCard);

        // Strengths Card
        const strengthsCard = createResultCard('Kekuatan', createList(data.strengths));
        resultsContent.appendChild(strengthsCard);

        // Weaknesses Card
        const weaknessesCard = createResultCard('Kelemahan', createList(data.weaknesses));
        resultsContent.appendChild(weaknessesCard);

        // Extracted Skills Card
        const skillsCard = createResultCard('Skill yang Diekstrak', createList(data.extracted_skills, true));
        resultsContent.appendChild(skillsCard);

        // Suggestions Card
        const suggestionsCard = createResultCard('Saran Perbaikan', createList(data.suggestions));
        resultsContent.appendChild(suggestionsCard);
    }

    function renderError(errorMessage) {
        resultsContent.innerHTML = ''; // Clear previous results
        const errorCard = document.createElement('div');
        errorCard.className = 'result-card';
        errorCard.style.borderColor = 'var(--error-color)';
        errorCard.innerHTML = `<h3>Terjadi Kesalahan</h3><p>${errorMessage}</p>`;
        resultsContent.appendChild(errorCard);
    }

    function createResultCard(title, content) {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `<h3>${title}</h3>${content}`;
        return card;
    }

    function createList(items, isInline = false) {
        if (!items || items.length === 0) {
            return '<p>Tidak ada data.</p>';
        }
        if (isInline) {
            return `<p>${items.join(', ')}</p>`;
        }
        return `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
    }
});

document.addEventListener('DOMContentLoaded', () => {
    // Application State
    let allNotes = [];
    let activeCategory = 'all';
    let searchQuery = '';

    // DOM Elements
    const refreshBtn = document.getElementById('refreshBtn');
    const syncStatus = document.getElementById('syncStatus');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const filterPills = document.getElementById('filterPills');
    const resultsCount = document.getElementById('resultsCount');
    const notesContainer = document.getElementById('notesContainer');
    const skeletonLoader = document.getElementById('skeletonLoader');
    const emptyState = document.getElementById('emptyState');
    const errorState = document.getElementById('errorState');
    const errorMessage = document.getElementById('errorMessage');
    const retryBtn = document.getElementById('retryBtn');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const exportCsvBtn = document.getElementById('exportCsvBtn');

    // Tweet Modal Elements
    const tweetModal = document.getElementById('tweetModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelTweetBtn = document.getElementById('cancelTweetBtn');
    const publishTweetBtn = document.getElementById('publishTweetBtn');
    const tweetTextArea = document.getElementById('tweetTextArea');
    const charCount = document.getElementById('charCount');
    const ringProgress = document.getElementById('ringProgress');
    const previewBadge = document.getElementById('previewBadge');
    const previewDate = document.getElementById('previewDate');
    const previewContent = document.getElementById('previewContent');

    // Toast Container
    const toastContainer = document.getElementById('toastContainer');

    // Fetch Release Notes from API
    async function fetchReleaseNotes(forceRefresh = false) {
        setLoadingState(true);
        try {
            const url = `/api/release-notes${forceRefresh ? '?refresh=true' : ''}`;
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            
            if (data.success) {
                allNotes = data.notes;
                updateSyncStatus(data.fetched_live);
                renderNotes();
                if (forceRefresh) {
                    showToast('Successfully refreshed release notes!', 'success');
                }
            } else {
                throw new Error(data.error || 'Failed to fetch release notes.');
            }
        } catch (error) {
            console.error('Error fetching release notes:', error);
            setErrorState(error.message);
            showToast('Failed to retrieve release notes.', 'error');
        } finally {
            setLoadingState(false);
        }
    }

    // Set Loading State
    function setLoadingState(isLoading) {
        if (isLoading) {
            skeletonLoader.classList.remove('hidden');
            notesContainer.classList.add('hidden');
            emptyState.classList.add('hidden');
            errorState.classList.add('hidden');
            refreshBtn.classList.add('spinning');
            refreshBtn.disabled = true;
            
            syncStatus.className = 'sync-status status-loading';
            syncStatus.querySelector('.status-label').textContent = 'Fetching updates...';
        } else {
            skeletonLoader.classList.add('hidden');
            refreshBtn.classList.remove('spinning');
            refreshBtn.disabled = false;
        }
    }

    // Set Error State
    function setErrorState(msg) {
        errorMessage.textContent = msg;
        errorState.classList.remove('hidden');
        notesContainer.classList.add('hidden');
        emptyState.classList.add('hidden');
        skeletonLoader.classList.add('hidden');
        
        syncStatus.className = 'sync-status status-cache';
        syncStatus.querySelector('.status-label').textContent = 'Connection Error';
    }

    // Update Status Indicator
    function updateSyncStatus(isLive) {
        if (isLive) {
            syncStatus.className = 'sync-status status-live';
            syncStatus.querySelector('.status-label').textContent = 'Live Feed Connected';
        } else {
            syncStatus.className = 'sync-status status-cache';
            syncStatus.querySelector('.status-label').textContent = 'Using Cached Version';
        }
    }

    // Toast Notifications
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = '';
        if (type === 'success') {
            icon = `<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5"></path></svg>`;
        } else {
            icon = `<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"></path></svg>`;
        }

        toast.innerHTML = `${icon}<span>${message}</span>`;
        toastContainer.appendChild(toast);
        
        // Remove after animation completes (3s total: 2.5s display + 0.5s fadeOut)
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    // Render Cards in DOM
    function renderNotes() {
        notesContainer.innerHTML = '';
        
        // Apply Filters
        const filtered = allNotes.filter(note => {
            const matchesCategory = activeCategory === 'all' || 
                note.category.toLowerCase() === activeCategory.toLowerCase();
            
            const matchesSearch = !searchQuery || 
                note.date.toLowerCase().includes(searchQuery) ||
                note.category.toLowerCase().includes(searchQuery) ||
                note.plain_text.toLowerCase().includes(searchQuery) ||
                note.content_html.toLowerCase().includes(searchQuery);

            return matchesCategory && matchesSearch;
        });

        resultsCount.textContent = `Showing ${filtered.length} update${filtered.length === 1 ? '' : 's'}`;

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
            notesContainer.classList.add('hidden');
            return;
        }

        emptyState.classList.add('hidden');
        notesContainer.classList.remove('hidden');

        filtered.forEach(note => {
            const card = document.createElement('article');
            card.className = 'note-card';
            
            // Get Category Badge Style Class
            let badgeClass = 'badge-update';
            const catLower = note.category.toLowerCase();
            if (catLower.includes('feature')) badgeClass = 'badge-feature';
            else if (catLower.includes('announcement')) badgeClass = 'badge-announcement';
            else if (catLower.includes('issue')) badgeClass = 'badge-issue';
            else if (catLower.includes('deprecation')) badgeClass = 'badge-deprecation';

            card.innerHTML = `
                <div class="note-header">
                    <div class="note-meta-left">
                        <span class="badge ${badgeClass}">${escapeHtml(note.category)}</span>
                        <time class="note-date" datetime="${note.updated_raw}">${escapeHtml(note.date)}</time>
                    </div>
                </div>
                <div class="note-body">
                    ${note.content_html}
                </div>
                <div class="note-footer">
                    <a href="${escapeHtml(note.link)}" target="_blank" rel="noopener noreferrer" class="btn-doc-link">
                        <span>Official Docs</span>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/>
                        </svg>
                    </a>
                    <div class="note-actions-right">
                        <button class="btn btn-copy-action" aria-label="Copy to clipboard" title="Copy update to clipboard">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                            </svg>
                            <span>Copy</span>
                        </button>
                        <button class="btn btn-tweet-action" aria-label="Tweet this update">
                            <svg viewBox="0 0 24 24" fill="currentColor">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                            <span>Tweet</span>
                        </button>
                    </div>
                </div>
            `;

            // Setup copy button event
            const copyBtn = card.querySelector('.btn-copy-action');
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(note.plain_text)
                    .then(() => {
                        copyBtn.classList.add('copied');
                        copyBtn.innerHTML = `
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"/>
                            </svg>
                            <span>Copied!</span>
                        `;
                        showToast('Copied update to clipboard!', 'success');
                        
                        setTimeout(() => {
                            copyBtn.classList.remove('copied');
                            copyBtn.innerHTML = `
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                                </svg>
                                <span>Copy</span>
                            `;
                        }, 2000);
                    })
                    .catch(err => {
                        console.error('Failed to copy: ', err);
                        showToast('Failed to copy text.', 'error');
                    });
            });

            // Setup tweet button event
            card.querySelector('.btn-tweet-action').addEventListener('click', () => {
                openTweetModal(note);
            });

            notesContainer.appendChild(card);
        });
    }

    // Helper to escape HTML tags in strings
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Filter pills click handling
    filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');
        activeCategory = pill.dataset.category;
        renderNotes();
    });

    // Live search handling
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        if (searchQuery.length > 0) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        renderNotes();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        renderNotes();
    });

    // Refresh controls
    refreshBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    retryBtn.addEventListener('click', () => {
        fetchReleaseNotes(true);
    });

    // Tweet Modal Handlers
    function openTweetModal(note) {
        // Pre-format default tweet text:
        // Category prefix (e.g. "[BigQuery Feature] ") + summary description + docs URL.
        const header = `[BigQuery ${note.category}] `;
        const footer = `\n\nRead more: ${note.link}`;
        
        // Calculate max allowed space for the main text:
        // 280 standard characters minus header and footer lengths.
        const maxTextSpace = 280 - header.length - footer.length;
        
        let summary = note.plain_text;
        if (summary.length > maxTextSpace) {
            summary = summary.substring(0, maxTextSpace - 4) + '...';
        }
        
        const initialText = `${header}${summary}${footer}`;
        
        // Setup Modal content
        tweetTextArea.value = initialText;
        previewBadge.className = `preview-badge badge-${note.category.toLowerCase().replace(/\s+/g, '-')}`;
        previewBadge.textContent = note.category;
        previewDate.textContent = note.date;
        previewContent.innerHTML = note.content_html;
        
        updateCharacterCount();
        
        // Show Modal
        tweetModal.classList.remove('hidden');
        tweetModal.setAttribute('aria-hidden', 'false');
        tweetTextArea.focus();
        // Place cursor at the start of text area for easy editing
        tweetTextArea.setSelectionRange(0, 0);
    }

    function closeTweetModal() {
        tweetModal.classList.add('hidden');
        tweetModal.setAttribute('aria-hidden', 'true');
        tweetTextArea.value = '';
    }

    function updateCharacterCount() {
        const currentLength = tweetTextArea.value.length;
        const limit = 280;
        const remaining = limit - currentLength;
        
        charCount.textContent = remaining;

        // Progress calculation for SVG Ring (Circumference is exactly 100)
        let percent = (currentLength / limit) * 100;
        if (percent > 100) percent = 100;
        
        ringProgress.setAttribute('stroke-dasharray', `${percent}, 100`);

        // Classes for Warn/Error states
        if (remaining < 0) {
            charCount.className = 'char-count count-error';
            ringProgress.className.baseVal = 'ring-fg ring-error';
            publishTweetBtn.classList.add('disabled');
        } else if (remaining <= 20) {
            charCount.className = 'char-count count-warn';
            ringProgress.className.baseVal = 'ring-fg ring-warn';
            publishTweetBtn.classList.remove('disabled');
        } else {
            charCount.className = 'char-count';
            ringProgress.className.baseVal = 'ring-fg';
            publishTweetBtn.classList.remove('disabled');
        }
    }

    // Wire Tweet Composer events
    tweetTextArea.addEventListener('input', updateCharacterCount);

    closeModalBtn.addEventListener('click', closeTweetModal);
    cancelTweetBtn.addEventListener('click', closeTweetModal);

    // Close on overlay click
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeTweetModal();
        }
    });

    // Close on ESC key press
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !tweetModal.classList.contains('hidden')) {
            closeTweetModal();
        }
    });

    publishTweetBtn.addEventListener('click', () => {
        if (publishTweetBtn.classList.contains('disabled')) return;
        
        const tweetText = tweetTextArea.value;
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        
        // Open Twitter intent in new window
        window.open(tweetUrl, '_blank', 'noopener,noreferrer,width=550,height=420');
        
        closeTweetModal();
        showToast('Redirected to X to publish your tweet!', 'success');
    });

    // Theme Toggle Functionality
    const sunIcon = themeToggleBtn.querySelector('.sun-icon');
    const moonIcon = themeToggleBtn.querySelector('.moon-icon');

    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
        } else {
            document.body.classList.remove('light-theme');
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        const isLightTheme = document.body.classList.toggle('light-theme');
        localStorage.setItem('theme', isLightTheme ? 'light' : 'dark');
        
        if (isLightTheme) {
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
            showToast('Swapped to Light Theme!', 'success');
        } else {
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
            showToast('Swapped to Dark Theme!', 'success');
        }
    });

    // CSV Export Functionality
    exportCsvBtn.addEventListener('click', () => {
        // Collect currently active notes (matching active search & category filters)
        const activeNotes = allNotes.filter(note => {
            const matchesCategory = activeCategory === 'all' || 
                note.category.toLowerCase() === activeCategory.toLowerCase();
            
            const matchesSearch = !searchQuery || 
                note.date.toLowerCase().includes(searchQuery) ||
                note.category.toLowerCase().includes(searchQuery) ||
                note.plain_text.toLowerCase().includes(searchQuery) ||
                note.content_html.toLowerCase().includes(searchQuery);

            return matchesCategory && matchesSearch;
        });

        if (activeNotes.length === 0) {
            showToast('No notes available to export.', 'error');
            return;
        }

        exportToCSV(activeNotes);
    });

    function exportToCSV(notes) {
        const headers = ['Date', 'Category', 'Link', 'Content'];
        const rows = notes.map(note => [
            note.date,
            note.category,
            note.link,
            note.plain_text
        ]);
        
        const escapeCSVValue = (val) => {
            if (val === undefined || val === null) return '';
            let stringVal = String(val);
            stringVal = stringVal.replace(/"/g, '""'); // Escape double quotes
            if (stringVal.includes(',') || stringVal.includes('"') || stringVal.includes('\n') || stringVal.includes('\r')) {
                return `"${stringVal}"`; // Wrap in quotes
            }
            return stringVal;
        };

        const csvContent = [
            headers.map(escapeCSVValue).join(','),
            ...rows.map(row => row.map(escapeCSVValue).join(','))
        ].join('\n');

        try {
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `bigquery_release_notes_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast(`Exported ${notes.length} items to CSV!`, 'success');
        } catch (error) {
            console.error('CSV export failed:', error);
            showToast('Failed to export CSV.', 'error');
        }
    }

    // Initial Fetch & Theme Load
    initTheme();
    fetchReleaseNotes(false);
});

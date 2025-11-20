// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const uploadCard = document.getElementById('uploadCard');
const uploadForm = document.getElementById('uploadForm');
const iconsGrid = document.getElementById('iconsGrid');
const noResults = document.getElementById('noResults');
const iconCount = document.getElementById('iconCount');
const uploadProgress = document.getElementById('uploadProgress');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const uploadModal = document.getElementById('uploadModal');
const uploadIconBtn = document.getElementById('uploadIconBtn');
const modalClose = document.getElementById('modalClose');
const modalOverlay = document.getElementById('modalOverlay');
const collectionsBtn = document.getElementById('collectionsBtn');
const collectionsSidebar = document.getElementById('collectionsSidebar');
const sidebarClose = document.getElementById('sidebarClose');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const favoritesGrid = document.getElementById('favoritesGrid');
const favoritesEmpty = document.getElementById('favoritesEmpty');
const collectionsBadge = document.getElementById('collectionsBadge');
const filterBtn = document.getElementById('filterBtn');
const filterDropdown = document.getElementById('filterDropdown');
const filterBtnText = document.getElementById('filterBtnText');
const filterWrapper = document.querySelector('.search-filter-wrapper');
const sectionTitle = document.querySelector('.section-title');
let downloadsBtn = document.getElementById('downloadsBtn');
const downloadsBadge = document.getElementById('downloadsBadge');
const myIconsBadge = document.getElementById('myIconsBadge');
const adminPanelBtn = document.getElementById('adminPanelBtn');
const adminPanelModal = document.getElementById('adminPanelModal');
const adminPanelClose = document.getElementById('adminPanelClose');
const adminPanelOverlay = document.getElementById('adminPanelOverlay');

// Toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Current filter
let currentFilter = 'all';
// My Icons mode
let myIconsMode = false;
// IP ban status
let isIPBanned = false;
// Downloads mode
let downloadsMode = false;
// Admin Users mode
let adminUsersMode = false;
// Current user (global)
let currentUser = null;

// Search function
async function searchIcons(query) {
    try {
        if (adminUsersMode && currentUser && currentUser.isAdmin) {
            // If in Admin Users mode, search users
            const response = await fetch('/api/admin/users');
            const data = await response.json();
            const users = data.users || [];
            const filteredUsers = users.filter(user => 
                user.username.toLowerCase().includes(query.toLowerCase()) ||
                user.email.toLowerCase().includes(query.toLowerCase())
            );
            await displayUsers(filteredUsers);
            updateIconCount(filteredUsers.length);
            return;
        }
        
        let icons;
        if (downloadsMode && currentUser) {
            // If in Downloads mode, search only downloaded icons
            const downloadsResponse = await fetch('/api/downloads');
            const downloadsData = await downloadsResponse.json();
            const downloadedIds = downloadsData.downloads || [];
            
            const response = await fetch('/api/icons');
            const allIcons = await response.json();
            const downloadedIcons = allIcons.filter(icon => 
                downloadedIds.includes(String(icon.id))
            );
            icons = downloadedIcons.filter(icon => 
                icon.name.toLowerCase().includes(query.toLowerCase())
            );
        } else if (myIconsMode && currentUser) {
            // If in My Icons mode, search only user's icons
            const response = await fetch('/api/icons');
            const allIcons = await response.json();
            const myIcons = allIcons.filter(icon => String(icon.userId) === String(currentUser.id));
            icons = myIcons.filter(icon => 
                icon.name.toLowerCase().includes(query.toLowerCase())
            );
        } else {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            icons = await response.json();
        }
        // Apply category filter
        const filteredIcons = applyCategoryFilter(icons);
        await displayIcons(filteredIcons);
        updateIconCount(filteredIcons.length);
    } catch (error) {
        console.error('Search error:', error);
        showToast('An error occurred during search', 'error');
    }
}

// Apply category filter
function applyCategoryFilter(icons) {
    if (currentFilter === 'all') {
        return icons;
    }
    return icons.filter(icon => icon.category === currentFilter);
}

// Display icons
async function displayIcons(icons) {
    // Get user information
    let userFavorites = [];
    
    // Use global currentUser, or fetch if not set
    if (!currentUser) {
        try {
            const userResponse = await fetch('/api/user');
            const userData = await userResponse.json();
            currentUser = userData.user;
        } catch (error) {
            console.error('User fetch error:', error);
        }
    }
    
    try {
        // Get user favorites if logged in
        if (currentUser) {
            const favoritesResponse = await fetch('/api/favorites');
            const favoritesData = await favoritesResponse.json();
            userFavorites = favoritesData.favorites || [];
        }
    } catch (error) {
        console.error('User fetch error:', error);
    }
    
    if (icons.length === 0) {
        iconsGrid.innerHTML = `
            <div class="no-results">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                </svg>
                <h3>No icons found matching your search</h3>
                <p>Try a different search term</p>
            </div>
        `;
        noResults.style.display = 'none';
        return;
    }

    noResults.style.display = 'none';
    iconsGrid.innerHTML = icons.map(icon => {
        const isOwner = currentUser && String(icon.userId) === String(currentUser.id);
        const isFavorite = userFavorites.includes(String(icon.id));
        return `
        <div class="icon-card" data-icon-id="${icon.id}">
            <div class="icon-image-wrapper">
                <img src="${icon.url}" alt="${icon.name}" loading="lazy" class="icon-image" draggable="false" oncontextmenu="return false;">
                <div class="icon-overlay">
                    ${currentUser ? `
                    <button class="icon-action-btn collection-btn ${isFavorite ? 'favorited' : ''}" onclick="toggleCollection('${icon.id}')" title="${isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}">
                        <img src="/img/collection.png" alt="Collection">
                    </button>
                    ` : ''}
                    ${isOwner ? `
                    <button class="icon-action-btn delete-icon-btn" onclick="deleteIcon('${icon.id}')" title="Delete">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="m19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                    ` : ''}
                    ${!isIPBanned ? `
                    <button class="icon-action-btn download-btn" onclick="downloadIcon('${icon.id}', '${icon.name.replace(/'/g, "\\'")}')" title="Download">
                        <img src="/img/download.png" alt="Download">
                    </button>
                    ` : ''}
                </div>
            </div>
        </div>
        `;
    }).join('');
}

// HTML escape
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Update icon count
function updateIconCount(count) {
    iconCount.textContent = `${count} icon${count !== 1 ? 's' : ''}`;
}

// File upload
async function uploadFiles(files) {
    if (files.length === 0) return;

    // Get selected category from category card
    const selectedCard = document.querySelector('.category-card.selected');
    const category = selectedCard ? selectedCard.dataset.category : 'icon';
    
    // Process each file
    const fileCategories = [];
    Array.from(files).forEach(file => {
        const fileType = file.type.toLowerCase();
        const fileName = file.name.toLowerCase();
        
        // Check if file type is allowed
        const allowedTypes = ['image/png', 'image/svg+xml', 'image/gif', 'video/mp4'];
        const allowedExtensions = ['.png', '.svg', '.gif', '.mp4'];
        const hasAllowedType = allowedTypes.includes(fileType);
        const hasAllowedExtension = allowedExtensions.some(ext => fileName.endsWith(ext));
        
        if (hasAllowedType || hasAllowedExtension) {
            // Use selected category
            let fileCategory = category;
            
            // Validate file type matches selected category
            if (category === 'animated') {
                // Animated: only GIF/MP4
                if (!fileType.includes('gif') && !fileType.includes('mp4') && !fileName.endsWith('.gif') && !fileName.endsWith('.mp4')) {
                    showToast('Animated Icon category only accepts GIF or MP4 files!', 'error');
                    return;
                }
            } else {
                // Icon/Sticker: only PNG/SVG
                if (!fileType.includes('png') && !fileType.includes('svg') && !fileName.endsWith('.png') && !fileName.endsWith('.svg')) {
                    showToast('Icon and Sticker categories only accept PNG or SVG files!', 'error');
                    return;
                }
            }
            
            fileCategories.push({ file, category: fileCategory });
        }
    });

    if (fileCategories.length === 0) {
        showToast('Only PNG, SVG, GIF and MP4 files are allowed!', 'error');
        return;
    }
    
    // Group files by category
    const categoryGroups = {};
    fileCategories.forEach(({ file, category }) => {
        if (!categoryGroups[category]) {
            categoryGroups[category] = [];
        }
        categoryGroups[category].push(file);
    });
    
    // Show upload progress
    uploadProgress.style.display = 'block';
    progressFill.style.width = '0%';
    progressText.textContent = 'Uploading...';
    
    // Upload files grouped by category
    let uploadCount = 0;
    let totalFiles = 0;
    let uploadedFiles = 0;
    
    // Calculate total files
    Object.values(categoryGroups).forEach(files => {
        totalFiles += files.length;
    });
    
    for (const [category, categoryFiles] of Object.entries(categoryGroups)) {
        const categoryFormData = new FormData();
        categoryFormData.append('category', category);
        categoryFiles.forEach(file => {
            categoryFormData.append('icons', file);
        });
        
        try {
            const xhr = new XMLHttpRequest();
            
            await new Promise((resolve, reject) => {
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable) {
                        const categoryProgress = (e.loaded / e.total) * 100;
                        const overallProgress = ((uploadedFiles + (categoryProgress / 100) * categoryFiles.length) / totalFiles) * 100;
                        progressFill.style.width = overallProgress + '%';
                        progressText.textContent = `Uploading... ${Math.round(overallProgress)}%`;
                    }
                });
                
                xhr.addEventListener('load', () => {
                    if (xhr.status === 200) {
                        try {
                            const response = JSON.parse(xhr.responseText);
                            uploadCount += response.uploaded || 0;
                            uploadedFiles += categoryFiles.length;
                            
                            // Show message if files were skipped
                            if (response.skipped && response.skipped > 0) {
                                if (response.uploaded > 0) {
                                    showToast(`${response.uploaded} new icon${response.uploaded !== 1 ? 's' : ''} uploaded, ${response.skipped} duplicate${response.skipped !== 1 ? 's' : ''} skipped`, 'warning');
                                } else {
                                    showToast(`All ${response.skipped} file${response.skipped !== 1 ? 's' : ''} already exist and were skipped`, 'warning');
                                }
                            }
                            resolve();
                        } catch (e) {
                            uploadCount += categoryFiles.length;
                            uploadedFiles += categoryFiles.length;
                            resolve();
                        }
                    } else {
                        try {
                            const errorResponse = JSON.parse(xhr.responseText);
                            reject(new Error(errorResponse.error || 'Upload failed'));
                        } catch (e) {
                            reject(new Error('Upload failed'));
                        }
                    }
                });
                
                xhr.addEventListener('error', () => {
                    reject(new Error('Upload error'));
                });
                
                xhr.open('POST', '/api/upload');
                xhr.send(categoryFormData);
            });
        } catch (error) {
            console.error('Upload error:', error);
            showToast('An error occurred during upload', 'error');
            uploadProgress.style.display = 'none';
            return;
        }
    }
    
    // Show success message
    progressFill.style.width = '100%';
    progressText.textContent = 'Completed!';
    // Success message is already shown in the load event handler if there were skipped files
    // Only show success toast if no warnings were shown
    if (uploadCount > 0) {
        const hasSkipped = Array.from(document.querySelectorAll('.toast.warning')).length > 0;
        if (!hasSkipped) {
            showToast(`${uploadCount} icon${uploadCount !== 1 ? 's' : ''} uploaded successfully!`, 'success');
        }
    }
    
    // Reload icons
    setTimeout(async () => {
        await loadIcons();
        await updateMyIconsBadge(); // Update My Icons badge after upload
        uploadProgress.style.display = 'none';
        fileInput.value = '';
        closeUploadModal();
    }, 500);
}

// Load icons
async function loadIcons() {
    // Reset modes when loading all icons
    myIconsMode = false;
    downloadsMode = false;
    adminUsersMode = false;
    // Update section title back to "Icons"
    if (sectionTitle) {
        sectionTitle.textContent = 'Icons';
    }
    if (searchInput) {
        searchInput.placeholder = 'Search for icons';
    }
    try {
        const response = await fetch('/api/icons');
        
        // Check if response is 403 (banned)
        if (response.status === 403) {
            isIPBanned = true;
            // Still try to display empty state
            await displayIcons([]);
            updateIconCount(0);
            return;
        }
        
        const icons = await response.json();
        // Apply category filter
        const filteredIcons = applyCategoryFilter(icons);
        await displayIcons(filteredIcons);
        updateIconCount(filteredIcons.length);
    } catch (error) {
        console.error('Error loading icons:', error);
        // Check if it's a ban error
        if (error.message && error.message.includes('banned')) {
            isIPBanned = true;
        }
        showToast('An error occurred while loading icons', 'error');
    }
}

// Download icon
async function downloadIcon(iconId, iconName) {
    // Check if user is logged in
    if (!currentUser) {
        // Open login modal
        openLoginModal();
        showToast('Please sign in to download icons', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/icons');
        const icons = await response.json();
        
        // Convert iconId to number for comparison (IDs can be numbers or strings)
        const iconIdNum = parseFloat(iconId);
        const icon = icons.find(i => {
            // Compare both as numbers and as strings
            return String(i.id) === String(iconId) || parseFloat(i.id) === iconIdNum;
        });
        
        if (!icon) {
            console.error('Icon not found:', iconId);
            showToast('Icon not found', 'error');
            return;
        }
        
        // Determine file extension based on fileType or filename
        let extension = '.png'; // default
        
        if (icon.fileType) {
            // Use fileType to determine extension
            if (icon.fileType === 'image/png') {
                extension = '.png';
            } else if (icon.fileType === 'image/svg+xml') {
                extension = '.svg';
            } else if (icon.fileType === 'image/gif') {
                extension = '.gif';
            } else if (icon.fileType === 'video/mp4') {
                extension = '.mp4';
            }
        } else if (icon.filename) {
            // Fallback: extract extension from filename
            const filenameMatch = icon.filename.match(/\.(png|svg|gif|mp4)$/i);
            if (filenameMatch) {
                extension = '.' + filenameMatch[1].toLowerCase();
            }
        }
        
        // Check download limit if user is logged in
        if (currentUser) {
            try {
                const downloadResponse = await fetch('/api/downloads/add', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ iconId: icon.id })
                });
                
                const downloadData = await downloadResponse.json();
                
                if (downloadResponse.status === 403) {
                    if (downloadData.error && downloadData.error.includes('banned')) {
                        showToast(downloadData.error, 'error');
                    } else {
                        showToast(`Download limit reached! You can download up to ${downloadData.limit} icons.`, 'error');
                    }
                    return;
                }
                
                if (downloadData.alreadyDownloaded) {
                    // Still allow download if already downloaded
                    // Update badge anyway to show current count
                    await updateDownloadsBadge();
                } else {
                    // Update downloads badge after successful add
                    await updateDownloadsBadge();
                }
            } catch (error) {
                console.error('Download tracking error:', error);
                // Continue with download even if tracking fails
            }
        }
        
        // Create download link
        const link = document.createElement('a');
        link.href = icon.url;
        link.download = `${iconName}${extension}`;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        
        // Clean up after a short delay
        setTimeout(() => {
            document.body.removeChild(link);
        }, 100);
        
        showToast('Icon downloaded!', 'success');
    } catch (error) {
        console.error('Download error:', error);
        showToast('An error occurred during download', 'error');
    }
}

// Delete icon
async function deleteIcon(iconId) {
    if (!confirm('Are you sure you want to delete this icon?')) {
        return;
    }

    try {
        const response = await fetch(`/api/icon/${iconId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showToast('Icon deleted successfully', 'success');
            await loadIcons();
            await updateMyIconsBadge(); // Update My Icons badge after deletion
        } else {
            throw new Error('Delete failed');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showToast('An error occurred during deletion', 'error');
    }
}

// Category change handler
function updateCategorySelection(selectedInput) {
    // Remove selected class from all options
    document.querySelectorAll('.category-option').forEach(option => {
        option.classList.remove('selected');
    });
    
    // Add selected class to the selected option
    if (selectedInput && selectedInput.closest('.category-option')) {
        selectedInput.closest('.category-option').classList.add('selected');
    }
    
    // Update description and file input
    const category = selectedInput ? selectedInput.value : 'icon';
    const uploadDescription = document.getElementById('uploadDescription');
    if (uploadDescription) {
        if (category === 'animated') {
            uploadDescription.textContent = 'or click to select (GIF/MP4 files)';
        } else {
            uploadDescription.textContent = 'or click to select (PNG/SVG files)';
        }
    }
}

// Initialize category selection - new card-based design
function initCategorySelection() {
    const categoryCards = document.querySelectorAll('.category-card');
    const categoryStep = document.getElementById('categoryStep');
    const fileStep = document.getElementById('fileStep');
    const fileStepTitle = document.getElementById('fileStepTitle');
    const fileInput = document.getElementById('fileInput');
    const uploadDescription = document.getElementById('uploadDescription');
    
    // Remove old listeners
    categoryCards.forEach(card => {
        const newCard = card.cloneNode(true);
        card.parentNode.replaceChild(newCard, card);
        
        // Add click listener
        newCard.addEventListener('click', function() {
            const category = this.dataset.category;
            
            // Remove selected class from all cards
            document.querySelectorAll('.category-card').forEach(c => {
                c.classList.remove('selected');
            });
            
            // Add selected class to clicked card
            this.classList.add('selected');
            
            // Update file input accept based on category
            if (fileInput) {
                if (category === 'animated') {
                    fileInput.accept = 'image/gif,video/mp4';
                    if (uploadDescription) {
                        uploadDescription.textContent = 'or click to select (GIF/MP4 files)';
                    }
                    if (fileStepTitle) {
                        fileStepTitle.textContent = 'Upload Animated Icon';
                    }
                } else {
                    fileInput.accept = 'image/png,image/svg+xml';
                    if (uploadDescription) {
                        uploadDescription.textContent = 'or click to select (PNG/SVG files)';
                    }
                    if (fileStepTitle) {
                        fileStepTitle.textContent = category === 'sticker' ? 'Upload Sticker' : 'Upload Icon';
                    }
                }
            }
            
            // Switch to file step
            setTimeout(() => {
                if (categoryStep) categoryStep.classList.remove('active');
                if (fileStep) fileStep.classList.add('active');
            }, 200);
        });
    });
}

// Auto-detect category based on file type
function detectCategoryFromFile(file) {
    const fileType = file.type.toLowerCase();
    const fileName = file.name.toLowerCase();
    
    // Animated files
    if (fileType === 'image/gif' || fileType === 'video/mp4' || fileName.endsWith('.gif') || fileName.endsWith('.mp4')) {
        return 'animated';
    }
    
    // Static image files (Icon or Sticker)
    if (fileType === 'image/png' || fileType === 'image/svg+xml' || fileName.endsWith('.png') || fileName.endsWith('.svg')) {
        // Default to icon, but user can change
        return 'icon';
    }
    
    return 'icon'; // Default
}

// Event Listeners
// Use onclick for better compatibility
if (uploadBtn && fileInput) {
    uploadBtn.onclick = function() {
        fileInput.click();
    };
}

if (fileInput) {
    fileInput.onchange = function(e) {
        if (e.target.files && e.target.files.length > 0) {
            uploadFiles(e.target.files);
        }
    };
}

// Drag and Drop
uploadCard.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadCard.classList.add('drag-over');
});

uploadCard.addEventListener('dragleave', () => {
    uploadCard.classList.remove('drag-over');
});

uploadCard.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadCard.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    uploadFiles(files);
});

// Filter dropdown functionality
if (filterBtn && filterDropdown) {
    filterBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        filterWrapper.classList.toggle('active');
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (filterWrapper && !filterWrapper.contains(e.target)) {
            filterWrapper.classList.remove('active');
        }
    });
    
    // Filter option selection
    const filterOptions = filterDropdown.querySelectorAll('.filter-option');
    filterOptions.forEach(option => {
        option.addEventListener('click', (e) => {
            e.stopPropagation();
            const filter = option.dataset.filter;
            currentFilter = filter;
            
            // Keep My Icons mode if already active, otherwise stay in normal mode
            
            // Update button text
            const optionText = option.querySelector('span').textContent;
            if (filterBtnText) {
                filterBtnText.textContent = optionText;
            }
            
            // Update search input placeholder based on filter
            if (searchInput) {
                if (myIconsMode) {
                    searchInput.placeholder = 'Search your icons';
                } else {
                    switch(filter) {
                        case 'all':
                            searchInput.placeholder = 'Search for icons';
                            break;
                        case 'icon':
                            searchInput.placeholder = 'Search for icons';
                            break;
                        case 'sticker':
                            searchInput.placeholder = 'Search for stickers';
                            break;
                        case 'animated':
                            searchInput.placeholder = 'Search for animated icons';
                            break;
                        default:
                            searchInput.placeholder = 'Search for icons';
                    }
                }
            }
            
            // Update active state
            filterOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            
            // Close dropdown
            filterWrapper.classList.remove('active');
            
            // Reload icons with filter
            const query = searchInput ? searchInput.value.trim() : '';
            if (query === '') {
                if (adminUsersMode) {
                    openAdminPanel();
                } else if (downloadsMode) {
                    showDownloads();
                } else if (myIconsMode) {
                    showMyIcons();
                } else {
                    loadIcons();
                }
            } else {
                searchIcons(query);
            }
        });
    });
    
    // Set default "All" as active
    const allOption = filterDropdown.querySelector('[data-filter="all"]');
    if (allOption) {
        allOption.classList.add('active');
    }
}

// Arama
let searchTimeout;
if (searchInput) {
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        const query = e.target.value.trim();
        
        searchTimeout = setTimeout(() => {
            if (query === '') {
                loadIcons();
            } else {
                searchIcons(query);
            }
        }, 300);
    });
}

if (searchBtn) {
    searchBtn.addEventListener('click', () => {
        const query = searchInput.value.trim();
        if (query === '') {
            loadIcons();
        } else {
            searchIcons(query);
        }
    });
}

if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if (query === '') {
                loadIcons();
            } else {
                searchIcons(query);
            }
        }
    });
}

// Collection toggle - Add/Remove from favorites
async function toggleCollection(iconId) {
    try {
        const response = await fetch('/api/favorites/toggle', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ iconId })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Update button in main grid
            const btn = document.querySelector(`[data-icon-id="${iconId}"] .collection-btn`);
            if (btn) {
                if (data.isFavorite) {
                    btn.classList.add('favorited');
                    btn.title = 'Remove from Favorites';
                    showToast('Added to favorites', 'success');
                } else {
                    btn.classList.remove('favorited');
                    btn.title = 'Add to Favorites';
                    showToast('Removed from favorites', 'success');
                }
            }
            
            // Update collections badge count
            await updateCollectionsBadge();
            
            // Update favorites sidebar if open
            if (collectionsSidebar && collectionsSidebar.classList.contains('active')) {
                // If removing from favorites, remove the icon from sidebar
                if (!data.isFavorite) {
                    const iconCard = favoritesGrid.querySelector(`[data-icon-id="${iconId}"]`);
                    if (iconCard) {
                        iconCard.remove();
                        // Check if sidebar is now empty
                        if (favoritesGrid.children.length === 0) {
                            favoritesGrid.style.display = 'none';
                            favoritesEmpty.style.display = 'flex';
                        }
                    }
                } else {
                    // If adding to favorites, reload to show the new icon
                    await loadFavorites();
                }
            }
        } else {
            if (response.status === 401) {
                showToast('Please sign in to add favorites', 'error');
            } else {
                showToast(data.error || 'Failed to update favorites', 'error');
            }
        }
    } catch (error) {
        console.error('Toggle collection error:', error);
        showToast('An error occurred', 'error');
    }
}

// Open collections sidebar
function openCollectionsSidebar() {
    if (collectionsSidebar) {
        collectionsSidebar.classList.add('active');
        document.body.style.overflow = 'hidden';
        loadFavorites();
    }
}

// Close collections sidebar
function closeCollectionsSidebar() {
    if (collectionsSidebar) {
        collectionsSidebar.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Update collections badge count
async function updateCollectionsBadge() {
    try {
        const response = await fetch('/api/favorites');
        
        // Check if response is 403 (banned)
        if (response.status === 403) {
            isIPBanned = true;
            return;
        }
        
        const data = await response.json();
        const favoriteCount = (data.favorites || []).length;
        
        if (collectionsBadge) {
            collectionsBadge.textContent = favoriteCount;
            if (favoriteCount === 0) {
                collectionsBadge.style.display = 'none';
            } else {
                collectionsBadge.style.display = 'flex';
            }
        }
    } catch (error) {
        console.error('Update badge error:', error);
    }
}

// Update downloads badge
async function updateDownloadsBadge() {
    try {
        // Re-select badge element in case DOM changed
        const badge = document.getElementById('downloadsBadge');
        
        if (!currentUser) {
            if (badge) {
                badge.textContent = '0/100';
            }
            return;
        }
        
        const response = await fetch('/api/downloads');
        const data = await response.json();
        const downloadCount = data.count || 0;
        const limit = data.limit || 100;
        
        if (badge) {
            badge.textContent = `${downloadCount}/${limit}`;
            console.log('Downloads badge updated:', `${downloadCount}/${limit}`);
        } else {
            console.warn('Downloads badge element not found');
        }
    } catch (error) {
        console.error('Update downloads badge error:', error);
    }
}

// Update My Icons badge
async function updateMyIconsBadge() {
    try {
        // Re-select badge element in case DOM changed
        const badge = document.getElementById('myIconsBadge');
        
        if (!currentUser) {
            if (badge) {
                badge.textContent = '0';
                badge.style.display = 'none';
            }
            return;
        }
        
        const response = await fetch('/api/icons');
        const allIcons = await response.json();
        // Filter icons by current user's ID
        const myIcons = allIcons.filter(icon => String(icon.userId) === String(currentUser.id));
        const iconCount = myIcons.length;
        
        if (badge) {
            badge.textContent = iconCount;
            if (iconCount === 0) {
                badge.style.display = 'none';
            } else {
                badge.style.display = 'flex';
            }
            console.log('My Icons badge updated:', iconCount);
        } else {
            console.warn('My Icons badge element not found');
        }
    } catch (error) {
        console.error('Update My Icons badge error:', error);
    }
}

// Load favorites into sidebar
async function loadFavorites() {
    try {
        const response = await fetch('/api/favorites');
        const data = await response.json();
        const favoriteIds = data.favorites || [];
        
        if (favoriteIds.length === 0) {
            favoritesGrid.style.display = 'none';
            favoritesEmpty.style.display = 'flex';
            return;
        }
        
        // Get all icons
        const iconsResponse = await fetch('/api/icons');
        const allIcons = await iconsResponse.json();
        
        // Filter to only favorite icons
        const favoriteIcons = allIcons.filter(icon => favoriteIds.includes(String(icon.id)));
        
        if (favoriteIcons.length === 0) {
            favoritesGrid.style.display = 'none';
            favoritesEmpty.style.display = 'flex';
            return;
        }
        
        favoritesGrid.style.display = 'grid';
        favoritesEmpty.style.display = 'none';
        
        // Display favorite icons
        favoritesGrid.innerHTML = favoriteIcons.map(icon => {
            return `
            <div class="icon-card" data-icon-id="${icon.id}">
                <div class="icon-image-wrapper">
                    <img src="${icon.url}" alt="${icon.name}" loading="lazy" class="icon-image" draggable="false" oncontextmenu="return false;">
                    <div class="icon-overlay">
                        <button class="icon-action-btn collection-btn favorited" onclick="toggleCollection('${icon.id}')" title="Remove from Favorites">
                            <img src="/img/collection.png" alt="Collection">
                        </button>
                        ${!isIPBanned ? `
                        <button class="icon-action-btn download-btn" onclick="downloadIcon('${icon.id}', '${icon.name.replace(/'/g, "\\'")}')" title="Download">
                            <img src="/img/download.png" alt="Download">
                        </button>
                        ` : ''}
                    </div>
                    <div class="icon-name-tooltip">${escapeHtml(icon.name)}</div>
                </div>
            </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Load favorites error:', error);
        showToast('Failed to load favorites', 'error');
    }
}

// Collections button event listener
if (collectionsBtn) {
    collectionsBtn.addEventListener('click', () => {
        openCollectionsSidebar();
    });
}

// Sidebar close event listeners
if (sidebarClose) {
    sidebarClose.addEventListener('click', () => {
        closeCollectionsSidebar();
    });
}

if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
        closeCollectionsSidebar();
    });
}

// Modal açma/kapama
function openUploadModal() {
    uploadModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Show category step, hide file step
    const categoryStep = document.getElementById('categoryStep');
    const fileStep = document.getElementById('fileStep');
    if (categoryStep) categoryStep.classList.add('active');
    if (fileStep) fileStep.classList.remove('active');
    
    // Initialize category selection
    setTimeout(() => {
        initCategorySelection();
        // Re-bind file input and upload button
        if (fileInput && uploadBtn) {
            uploadBtn.onclick = () => {
                fileInput.click();
            };
        }
    }, 50);
}

function closeUploadModal() {
    uploadModal.classList.remove('active');
    document.body.style.overflow = '';
    // Progress'i sıfırla
    uploadProgress.style.display = 'none';
    progressFill.style.width = '0%';
    fileInput.value = '';
    // Reset to category step
    const categoryStep = document.getElementById('categoryStep');
    const fileStep = document.getElementById('fileStep');
    if (categoryStep) categoryStep.classList.add('active');
    if (fileStep) fileStep.classList.remove('active');
    // Remove selected class from cards
    document.querySelectorAll('.category-card').forEach(card => {
        card.classList.remove('selected');
    });
}

// Modal event listeners
if (uploadIconBtn) {
    uploadIconBtn.addEventListener('click', openUploadModal);
}

const modalClose2 = document.getElementById('modalClose2');
const stepBack = document.getElementById('stepBack');

if (modalClose) {
    modalClose.addEventListener('click', closeUploadModal);
}

if (modalClose2) {
    modalClose2.addEventListener('click', closeUploadModal);
}

if (stepBack) {
    stepBack.addEventListener('click', () => {
        const categoryStep = document.getElementById('categoryStep');
        const fileStep = document.getElementById('fileStep');
        if (categoryStep) categoryStep.classList.add('active');
        if (fileStep) fileStep.classList.remove('active');
    });
}

if (modalOverlay) {
    modalOverlay.addEventListener('click', closeUploadModal);
}

// ESC tuşu ile modal kapatma
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && uploadModal.classList.contains('active')) {
        closeUploadModal();
    }
});

// Login Modal
const loginModal = document.getElementById('loginModal');
const loginBtn = document.getElementById('loginBtn');
const loginModalClose = document.getElementById('loginModalClose');
const loginModalOverlay = document.getElementById('loginModalOverlay');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const showRegister = document.getElementById('showRegister');
const showLogin = document.getElementById('showLogin');
const loginFormElement = document.getElementById('loginFormElement');
const registerFormElement = document.getElementById('registerFormElement');

function openLoginModal() {
    loginModal.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Login formunu göster
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
}

function closeLoginModal() {
    loginModal.classList.remove('active');
    document.body.style.overflow = '';
    // Formları temizle
    loginFormElement.reset();
    registerFormElement.reset();
}

if (loginBtn) {
    loginBtn.addEventListener('click', openLoginModal);
}

if (loginModalClose) {
    loginModalClose.addEventListener('click', closeLoginModal);
}

if (loginModalOverlay) {
    loginModalOverlay.addEventListener('click', closeLoginModal);
}

if (showRegister) {
    showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
    });
}

if (showLogin) {
    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        registerForm.classList.remove('active');
        loginForm.classList.add('active');
    });
}

// ESC tuşu ile login modal kapatma
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && loginModal.classList.contains('active')) {
        closeLoginModal();
    }
});

// Photo upload preview
const photoUploadBtn = document.getElementById('photoUploadBtn');
const registerPhoto = document.getElementById('registerPhoto');
const photoPreview = document.getElementById('photoPreview');
const photoPreviewImg = document.getElementById('photoPreviewImg');
const photoRemoveBtn = document.getElementById('photoRemoveBtn');

if (photoUploadBtn && registerPhoto) {
    photoUploadBtn.addEventListener('click', () => {
        registerPhoto.click();
    });

    registerPhoto.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                photoPreviewImg.src = event.target.result;
                photoPreview.style.display = 'block';
                photoUploadBtn.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });

    if (photoRemoveBtn) {
        photoRemoveBtn.addEventListener('click', () => {
            registerPhoto.value = '';
            photoPreview.style.display = 'none';
            photoUploadBtn.style.display = 'flex';
        });
    }
}

// Form submit handlers
if (loginFormElement) {
    loginFormElement.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showToast('Sign in successful!', 'success');
                closeLoginModal();
                // Reload page so EJS template updates
                setTimeout(() => {
                    window.location.reload();
                }, 500);
            } else {
                showToast(data.error || 'Sign in failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showToast('An error occurred during sign in', 'error');
        }
    });
}

if (registerFormElement) {
    registerFormElement.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
        
        if (password !== passwordConfirm) {
            showToast('Passwords do not match!', 'error');
            return;
        }
        
        const formData = new FormData();
        formData.append('username', username);
        formData.append('email', email);
        formData.append('password', password);
        
        if (registerPhoto.files[0]) {
            formData.append('photo', registerPhoto.files[0]);
        }
        
        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showToast('Sign up successful!', 'success');
                closeLoginModal();
                // Reload page so EJS template updates
                setTimeout(() => {
                    window.location.reload();
                }, 500);
            } else {
                showToast(data.error || 'Sign up failed', 'error');
            }
        } catch (error) {
            console.error('Register error:', error);
            showToast('An error occurred during sign up', 'error');
        }
    });
}

// Update user UI
function updateUserUI(user) {
    const loginBtn = document.getElementById('loginBtn');
    const userMenuEl = document.getElementById('userMenu');
    const userPhotoEl = document.getElementById('userPhoto');
    const uploadIconBtn = document.getElementById('uploadIconBtn');
    
    if (user) {
        if (loginBtn) loginBtn.style.display = 'none';
        if (userMenuEl) {
            userMenuEl.style.display = 'flex';
            if (userPhotoEl && user.photo) {
                userPhotoEl.src = user.photo;
            }
        }
        if (uploadIconBtn) uploadIconBtn.style.display = 'flex';
        // Update collections badge when user logs in
        updateCollectionsBadge();
    } else {
        if (loginBtn) loginBtn.style.display = 'block';
        if (userMenuEl) userMenuEl.style.display = 'none';
        if (uploadIconBtn) uploadIconBtn.style.display = 'none';
        // Hide badge when user logs out
        if (collectionsBadge) {
            collectionsBadge.style.display = 'none';
        }
    }
}

// Check if IP is banned
async function checkIPBan() {
    try {
        const response = await fetch('/api/user');
        
        // Check if response is 403
        if (response.status === 403) {
            // Clone response to read both text and json
            const clonedResponse = response.clone();
            let data;
            try {
                data = await response.json();
                if (data && data.error && data.error.includes('banned')) {
                    isIPBanned = true;
                    return true;
                }
            } catch (e) {
                // If JSON parse fails, check if it's HTML (ban page)
                try {
                    const text = await clonedResponse.text();
                    if (text.includes('banned') || text.includes('DOCTYPE')) {
                        isIPBanned = true;
                        return true;
                    }
                } catch (textError) {
                    // If both fail, assume banned
                    isIPBanned = true;
                    return true;
                }
            }
        }
        isIPBanned = false;
        return false;
    } catch (error) {
        // If error, assume not banned
        isIPBanned = false;
        return false;
    }
}

// Load user information
async function loadUser() {
    try {
        // Check IP ban first
        const banned = await checkIPBan();
        if (banned) {
            // Don't block the page, just hide download buttons
            return;
        }
        
        const response = await fetch('/api/user');
        
        // Check if response is 403 (banned)
        if (response.status === 403) {
            isIPBanned = true;
            return;
        }
        
        let data;
        try {
            data = await response.json();
        } catch (error) {
            // If JSON parse fails, might be HTML (ban page)
            console.error('User load error:', error);
            isIPBanned = true;
            return;
        }
        
        if (data.user) {
            currentUser = data.user; // Set global currentUser
            updateUserUI(data.user);
            await updateDownloadsBadge(); // Update downloads badge when user loads
            await updateMyIconsBadge(); // Update My Icons badge when user loads
        } else {
            currentUser = null; // Reset if no user
            if (downloadsBadge) {
                downloadsBadge.textContent = '0/100';
            }
            if (myIconsBadge) {
                myIconsBadge.textContent = '0';
                myIconsBadge.style.display = 'none';
            }
        }
        // Initialize user menu after user is loaded
        initUserMenu();
    } catch (error) {
        console.error('User load error:', error);
        currentUser = null;
        initUserMenu();
    }
}

// User dropdown toggle
const userPhoto = document.getElementById('userPhoto');
const userMenu = document.getElementById('userMenu');
const logoutBtn = document.getElementById('logoutBtn');
let myIconsBtn = document.getElementById('myIconsBtn');

// Initialize user menu event listeners
let userMenuInitialized = false;
function initUserMenu() {
    myIconsBtn = document.getElementById('myIconsBtn');
    downloadsBtn = document.getElementById('downloadsBtn');
    
    // Only add event listeners once
    if (!userMenuInitialized) {
        if (userPhoto && userMenu) {
            userPhoto.addEventListener('click', (e) => {
                e.stopPropagation();
                userMenu.classList.toggle('active');
            });
        }

        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                logout();
            });
        }
        userMenuInitialized = true;
    }

    // My Icons button - re-bind each time in case it was just added to DOM
    if (myIconsBtn) {
        // Remove existing listener if any by cloning
        const newMyIconsBtn = myIconsBtn.cloneNode(true);
        if (myIconsBtn.parentNode) {
            myIconsBtn.parentNode.replaceChild(newMyIconsBtn, myIconsBtn);
            myIconsBtn = newMyIconsBtn;
        }
        myIconsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('My Icons button clicked');
            showMyIcons();
        });
    }
    
    // Downloads button - re-bind each time in case it was just added to DOM
    if (downloadsBtn) {
        // Remove existing listener if any by cloning
        const newDownloadsBtn = downloadsBtn.cloneNode(true);
        if (downloadsBtn.parentNode) {
            downloadsBtn.parentNode.replaceChild(newDownloadsBtn, downloadsBtn);
            downloadsBtn = newDownloadsBtn;
        }
        downloadsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('Downloads button clicked');
            showDownloads();
        });
    }
    
    // Admin Panel button - re-bind each time in case it was just added to DOM
    const adminBtn = document.getElementById('adminPanelBtn');
    if (adminBtn) {
        // Remove existing listener if any by cloning
        const newAdminBtn = adminBtn.cloneNode(true);
        if (adminBtn.parentNode) {
            adminBtn.parentNode.replaceChild(newAdminBtn, adminBtn);
        }
        newAdminBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            console.log('Admin Panel button clicked');
            openAdminPanel();
        });
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    if (userMenu && !userMenu.contains(e.target)) {
        userMenu.classList.remove('active');
    }
});

// Logout function
async function logout() {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });
        
        if (response.ok) {
            showToast('Logged out successfully', 'success');
            setTimeout(() => {
                window.location.reload();
            }, 500);
        }
    } catch (error) {
        console.error('Logout error:', error);
        showToast('An error occurred during logout', 'error');
    }
}

// My Icons function
async function showMyIcons() {
    console.log('showMyIcons called');
    if (!currentUser) {
        showToast('Please login to view your icons', 'error');
        return;
    }
    
    downloadsMode = false;
    myIconsMode = true;
    // Update section title
    if (sectionTitle) {
        sectionTitle.textContent = 'My Icons';
    }
    try {
        const response = await fetch('/api/icons');
        const allIcons = await response.json();
        // Filter icons by current user's ID
        const myIcons = allIcons.filter(icon => String(icon.userId) === String(currentUser.id));
        // Apply category filter
        const filteredIcons = applyCategoryFilter(myIcons);
        await displayIcons(filteredIcons);
        updateIconCount(filteredIcons.length);
        // Update search input placeholder
        if (searchInput) {
            searchInput.value = '';
            searchInput.placeholder = 'Search your icons';
        }
        // Close dropdown
        if (userMenu) {
            userMenu.classList.remove('active');
        }
    } catch (error) {
        console.error('My Icons error:', error);
        showToast('An error occurred while loading your icons', 'error');
    }
}

// Downloads function
async function showDownloads() {
    console.log('showDownloads called');
    if (!currentUser) {
        showToast('Please login to view your downloads', 'error');
        return;
    }
    
    myIconsMode = false;
    downloadsMode = true;
    // Update section title
    if (sectionTitle) {
        sectionTitle.textContent = 'Downloads';
    }
    try {
        const downloadsResponse = await fetch('/api/downloads');
        const downloadsData = await downloadsResponse.json();
        const downloadedIds = downloadsData.downloads || [];
        
        if (downloadedIds.length === 0) {
            iconsGrid.innerHTML = `
                <div class="no-results">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <h3>No downloads yet</h3>
                    <p>Start downloading icons to see them here</p>
                </div>
            `;
            updateIconCount(0);
            return;
        }
        
        // Get all icons and filter by downloaded IDs
        const response = await fetch('/api/icons');
        const allIcons = await response.json();
        const downloadedIcons = allIcons.filter(icon => 
            downloadedIds.includes(String(icon.id))
        );
        
        // Apply category filter
        const filteredIcons = applyCategoryFilter(downloadedIcons);
        await displayIcons(filteredIcons);
        updateIconCount(filteredIcons.length);
        
        // Update search input placeholder
        if (searchInput) {
            searchInput.value = '';
            searchInput.placeholder = 'Search your downloads';
        }
        
        // Close dropdown
        if (userMenu) {
            userMenu.classList.remove('active');
        }
    } catch (error) {
        console.error('Downloads error:', error);
        showToast('An error occurred while loading your downloads', 'error');
    }
}

// Admin Panel functions - Show users in main page
async function openAdminPanel() {
    if (!currentUser || !currentUser.isAdmin) {
        showToast('Access denied. Admin only.', 'error');
        return;
    }
    
    myIconsMode = false;
    downloadsMode = false;
    adminUsersMode = true;
    
    // Update section title
    if (sectionTitle) {
        sectionTitle.textContent = 'Users';
    }
    
    try {
        const [usersResponse, bannedResponse] = await Promise.all([
            fetch('/api/admin/users'),
            fetch('/api/admin/banned')
        ]);
        
        const usersData = await usersResponse.json();
        let users = usersData.users || [];
        
        // Get banned users to mark them
        try {
            const bannedData = await bannedResponse.json();
            const banned = bannedData.banned || {};
            
            // Mark banned users and add IP info
            users = users.map(user => {
                const userId = String(user.id);
                const userData = { ...user };
                if (banned[userId] && banned[userId].isBanned) {
                    userData.isBanned = true;
                }
                return userData;
            });
        } catch (error) {
            console.error('Failed to load banned users:', error);
        }
        
        await displayUsers(users);
        updateIconCount(users.length);
        
        // Update search input placeholder
        if (searchInput) {
            searchInput.value = '';
            searchInput.placeholder = 'Search users';
        }
        
        // Close dropdown
        if (userMenu) {
            userMenu.classList.remove('active');
        }
    } catch (error) {
        console.error('Admin panel load error:', error);
        showToast('Failed to load users', 'error');
    }
}

async function displayUsers(users) {
    if (users.length === 0) {
        iconsGrid.innerHTML = `
            <div class="no-results">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <h3>No users found</h3>
                <p>No registered users yet</p>
            </div>
        `;
        return;
    }
    
    iconsGrid.innerHTML = users.map(user => {
        // Check if user is banned
        const isBanned = user.isBanned || false;
        const lastIP = user.lastIP || 'Unknown';
        
        return `
        <div class="user-card-horizontal ${isBanned ? 'user-banned' : ''}" data-user-id="${user.id}">
            <div class="user-photo-section">
                ${user.photo ? `
                    <img src="${user.photo}" alt="${user.username}" class="user-photo-img-horizontal" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                ` : ''}
                <div class="user-photo-placeholder-horizontal" ${user.photo ? 'style="display: none;"' : ''}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                </div>
            </div>
            <div class="user-info-horizontal">
                <div class="user-info-main">
                    <h3 class="user-name-horizontal">${escapeHtml(user.username)}</h3>
                    <p class="user-email-horizontal">${escapeHtml(user.email)}</p>
                    <p class="user-ip-horizontal">IP: ${escapeHtml(lastIP)}</p>
                    <div class="user-badges">
                        ${user.isAdmin ? '<span class="admin-badge-inline">Admin</span>' : ''}
                        ${isBanned ? '<span class="banned-badge">Banned</span>' : ''}
                    </div>
                </div>
                <div class="user-actions-horizontal">
                    <button class="icon-action-btn ${isBanned ? 'unban-btn' : 'ban-btn'} ${user.isAdmin ? 'disabled-btn' : ''}" 
                            ${user.isAdmin ? 'disabled' : `onclick="${isBanned ? 'unbanUser' : 'banUser'}('${user.id}')"`} 
                            title="${user.isAdmin ? 'Cannot ban admin users' : (isBanned ? 'Unban User' : 'Ban User')}">
                        ${isBanned ? `
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M9 12l2 2 4-4"></path>
                            <circle cx="12" cy="12" r="10"></circle>
                        </svg>
                        ` : `
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
                        </svg>
                        `}
                    </button>
                    ${!user.isAdmin ? `
                    <button class="icon-action-btn delete-icon-btn" onclick="deleteUser('${user.id}')" title="Delete User">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="m19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                    ` : ''}
                </div>
            </div>
        </div>
        `;
    }).join('');
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/users/${userId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('User deleted successfully', 'success');
            // Reload users list
            await openAdminPanel();
        } else {
            const data = await response.json();
            showToast(data.error || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Delete user error:', error);
        showToast('An error occurred while deleting user', 'error');
    }
}

// Ban user function
async function banUser(userId) {
    if (!confirm('Are you sure you want to ban this user? They will not be able to access the site.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/ban`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showToast('User banned successfully', 'success');
            // Reload users list
            await openAdminPanel();
        } else {
            const data = await response.json();
            showToast(data.error || 'Failed to ban user', 'error');
        }
    } catch (error) {
        console.error('Ban user error:', error);
        showToast('An error occurred while banning user', 'error');
    }
}

// Unban user function
async function unbanUser(userId) {
    if (!confirm('Are you sure you want to unban this user? They will be able to access the site again.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/unban`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showToast('User unbanned successfully', 'success');
            // Reload users list
            await openAdminPanel();
        } else {
            const data = await response.json();
            showToast(data.error || 'Failed to unban user', 'error');
        }
    } catch (error) {
        console.error('Unban user error:', error);
        showToast('An error occurred while unbanning user', 'error');
    }
}

// Global functions
window.deleteUser = deleteUser;
window.banUser = banUser;
window.unbanUser = unbanUser;

// On page load
document.addEventListener('DOMContentLoaded', async () => {
    // Check for ban message on page load
    const urlParams = new URLSearchParams(window.location.search);
    const banned = urlParams.get('banned');
    if (banned === 'true') {
        isIPBanned = true;
    } else {
        // Check IP ban status
        await checkIPBan();
    }
    
    // Initialize user menu first (in case user is already logged in)
    initUserMenu();
    await loadUser();
    await loadIcons();
    await updateCollectionsBadge();
    await updateDownloadsBadge();
    await updateMyIconsBadge();
    // Initialize category selection
    initCategorySelection();
    // Set default placeholder
    if (searchInput) {
        searchInput.placeholder = 'Search for icons';
    }
});

// Global functions
window.downloadIcon = downloadIcon;
window.deleteIcon = deleteIcon;
window.toggleCollection = toggleCollection;


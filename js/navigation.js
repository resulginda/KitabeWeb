// Navigation System
let currentPage = 'home';
let currentPageParams = {};

export function initNavigation() {
    // Tab navigation
    const navTabs = document.querySelectorAll('.nav-tab');
    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const page = tab.dataset.page;
            navigateToPage(page);
        });
    });

    // Mobile menu toggle
    const menuToggle = document.getElementById('nav-menu-toggle');
    const navTabsContainer = document.getElementById('nav-tabs');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            navTabsContainer.classList.toggle('active');
        });
    }

    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.navbar') && navTabsContainer.classList.contains('active')) {
            navTabsContainer.classList.remove('active');
        }
    });
}

export function navigateToPage(pageName, params = {}) {
    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });

    // Show target page
    const targetPage = document.getElementById(`page-${pageName}`);
    if (targetPage) {
        targetPage.classList.add('active');
        currentPage = pageName;
        currentPageParams = params || {};
    }

    // Update active tab (only for main tabs)
    const mainTabs = ['home', 'list', 'nearby', 'route', 'account'];
    const navTabs = document.querySelectorAll('.nav-tab');
    navTabs.forEach(tab => {
        if (tab.dataset.page === pageName && mainTabs.includes(pageName)) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    // Close mobile menu
    const navTabsContainer = document.getElementById('nav-tabs');
    if (navTabsContainer) {
        navTabsContainer.classList.remove('active');
    }

    // Trigger page-specific initialization with params
    const pageNameCamel = pageName.split('-').map((word, i) => 
        i === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
    ).join('');
    const initFunctionName = `init${pageNameCamel.charAt(0).toUpperCase() + pageNameCamel.slice(1)}Page`;
    
    // Wait a bit for page to be visible, then initialize
    setTimeout(() => {
        if (window[initFunctionName]) {
            window[initFunctionName](params);
        }
    }, 50);
    
    // If Google Maps is ready, also trigger map initialization for map pages
    if (window.googleMapsReady && (pageName === 'home' || pageName === 'nearby')) {
        window.addEventListener('googlemapsready', () => {
            if (window[initFunctionName]) {
                window[initFunctionName](params);
            }
        }, { once: true });
    }
}

export function getCurrentPageParams() {
    return currentPageParams;
}

export function getCurrentPage() {
    return currentPage;
}

// Make navigateToPage available globally
window.navigateToPage = navigateToPage;


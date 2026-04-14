/**
 * FlexNet JSX Router with Hash-Based Routing
 * SPA-compatible - works without server configuration
 */

(function() {
  'use strict';

  const createTemplateCache = () => {
    const cache = new Map();
    
    return Object.freeze({
      get: (key) => cache.get(key) || null,
      set: (key, value) => {
        cache.set(key, Object.freeze(value));
        return value;
      },
      has: (key) => cache.has(key),
      clear: (pattern) => {
        if (!pattern) {
          cache.clear();
          return;
        }
        for (const key of cache.keys()) {
          if (key.includes(pattern)) {
            cache.delete(key);
          }
        }
      },
      size: () => cache.size
    });
  };

  const templateCache = createTemplateCache();

  // ============================================================================
  // Pure Functions - Hash Path Utilities
  // ============================================================================

  /**
   * Extract path from hash
   * @type {() -> String}
   */
  const getPathFromHash = () => {
    const hash = window.location.hash;
    if (!hash || hash === '#' || hash === '#/') {
      return '/';
    }
    // Remove leading # and normalize
    return hash.startsWith('#') ? hash.slice(1) : hash;
  };

  /**
   * Convert path to hash format
   * @type {(path: String) -> String}
   */
  const pathToHash = (path) => {
    const normalized = normalizePath(path);
    return '#' + normalized;
  };

  // ============================================================================
  // Pure Functions - Hero Generation
  // ============================================================================

  const generateHeroHTML = (hero) => {
    if (!hero) return '';
    
    const actions = hero.actions || [];
    const actionsHTML = actions.length > 0
      ? actions.map(action => {
          const buttonClass = action.primary 
            ? 'c-hero__button c-hero__button--primary'
            : 'c-hero__button c-hero__button--secondary';
          // Convert action URLs to hash format
          const url = action.url.startsWith('/') ? '#' + action.url : action.url;
          return `<a href="${url}" class="${buttonClass}">${action.label}</a>`;
        }).join('\n                ')
      : '';
    
    // Only include actions div if there are actions
    const actionsSection = actionsHTML 
      ? `<div class="c-hero__actions">
                ${actionsHTML}
              </div>`
      : '';
    
    return `
            <section class="c-hero">
              <h1 class="c-hero__title">${hero.title || ''}</h1>
              <p class="c-hero__subtitle">${hero.subtitle || ''}</p>
              ${actionsSection}
            </section>`;
  };

  /**
   * Get hero for section - checks localStorage first, falls back to config
   * @type {(config: Config, section: String) -> Hero | null}
   */
  const getHeroForSection = (config, section) => {
    // Check localStorage for admin panel hero changes
    try {
      const stored = localStorage.getItem('flexnet-admin-state');
      if (stored) {
        const savedState = JSON.parse(stored);
        if (savedState.heroes && savedState.heroes.length > 0) {
          // Find hero assigned to this section
          const localHero = savedState.heroes.find(h => h.assignedSection === section);
          if (localHero) {
            console.log('[Router] Using localStorage hero for section:', section);
            // Return hero with content support
            if (localHero.content) {
              return {
                title: localHero.title || '',
                subtitle: localHero.subtitle || '',
                actions: localHero.actions || [],
                content: localHero.content
              };
            }
            return {
              title: localHero.title || '',
              subtitle: localHero.subtitle || '',
              actions: localHero.actions || []
            };
          }
          // Heroes exist in localStorage but none for this section = section has no hero
          // (could have been deleted)
          console.log('[Router] No localStorage hero for section:', section);
          return null;
        }
      }
    } catch (e) {
      console.warn('[Router] Failed to read localStorage heroes');
    }
    
    // Fall back to config
    return window.FlexNetSiteConfig.getSectionHero(config, section);
  };

  // ============================================================================
  // Pure Functions - Content Extraction
  // ============================================================================

  const extractPageContent = (html) => {
    // Check if this is a full HTML document or a fragment
    const isFullDocument = html.trim().toLowerCase().startsWith('<!doctype') || 
                          html.trim().toLowerCase().startsWith('<html');
    
    // If it's a fragment (like admin/index.html), return as-is
    if (!isFullDocument) {
      return html;
    }
    
    // For full documents, extract #page-content
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const pageContent = doc.getElementById('page-content');
    
    if (pageContent) {
      return pageContent.innerHTML;
    }
    
    // Fallback for full documents without #page-content
    return doc.body ? doc.body.innerHTML : html;
  };

  // ============================================================================
  // Pure Functions - Route Building
  // ============================================================================

  const buildRoutesFromConfig = (config) => {
    if (!config || !config.sections) {
      return Object.freeze([]);
    }

    const routes = [];

    Object.keys(config.sections).forEach(sectionName => {
      const section = config.sections[sectionName];
      
      if (section.pages && Array.isArray(section.pages)) {
        section.pages.forEach(page => {
          routes.push(Object.freeze({
            path: page.route,
            section: sectionName,
            label: page.label,
            view: page.view,
            content: page.content || null
          }));
        });
      }
    });

    return Object.freeze(routes);
  };

  const findRoute = (path, routes) => {
    return routes.find(route => route.path === path) || null;
  };

  const normalizePath = (path) => {
    let normalized = path.trim();
    
    // Remove hash if present
    if (normalized.startsWith('#')) {
      normalized = normalized.slice(1);
    }
    
    if (!normalized.startsWith('/')) {
      normalized = '/' + normalized;
    }
    
    if (normalized !== '/' && normalized.endsWith('/')) {
      normalized = normalized.slice(0, -1);
    }
    
    return normalized;
  };

  // ============================================================================
  // Effect Functions - Template Loading
  // ============================================================================

  const toFetchableTemplateUrl = (url) => {
    try {
      const parsed = new URL(url, window.location.origin);
      // Always fetch template paths from current origin to avoid CORS host mismatch.
      return parsed.pathname + parsed.search + parsed.hash;
    } catch (error) {
      return url;
    }
  };

  const loadTemplate = async (url, version = '1.0.0') => {
    const cacheKey = `${url}?v=${version}`;
    
    const cached = templateCache.get(cacheKey);
    if (cached) {
      console.log(`[Router] Cache HIT: ${url}`);
      return cached;
    }
    
    console.log(`[Router] Cache MISS: ${url}`);
    
    const fetchUrl = toFetchableTemplateUrl(url);
    const response = await fetch(fetchUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to load template: ${url} (${response.status})`);
    }
    
    const template = await response.text();
    
    return templateCache.set(cacheKey, template);
  };

  const injectContent = (html, containerId, callback) => {
    const container = document.getElementById(containerId);
    
    if (!container) {
      console.error(`[Router] Container not found: ${containerId}`);
      if (callback) callback();
      return;
    }

    requestAnimationFrame(() => {
      container.innerHTML = html;
      // Call callback after DOM update
      if (callback) {
        requestAnimationFrame(callback);
      }
    });
  };

  // ============================================================================
  // Effect Functions - Navigation
  // ============================================================================

  const emitRouteChange = (detail) => {
    const event = new CustomEvent('routechange', {
      detail: Object.freeze(detail),
      bubbles: true,
      cancelable: false
    });
    
    window.dispatchEvent(event);
  };

  /**
   * Update browser hash (replaces history.pushState)
   * @type {(path: String, push: Boolean) -> void}
   */
  const updateHash = (path, push = true) => {
    const hashPath = pathToHash(path);
    if (push) {
      window.location.hash = hashPath.slice(1); // Remove # since location.hash adds it
    } else {
      // Replace current hash without adding history entry
      const url = window.location.pathname + window.location.search + hashPath;
      window.history.replaceState({ path }, '', url);
    }
  };

  const navigate = async (path, routes, config, containerId, pushToHistory = true) => {
    const startTime = performance.now();
    let normalizedPath = normalizePath(path);
    
    // Handle home route "/" - redirect to first page of first section (respects localStorage order)
    if (normalizedPath === '/' && config.navigation && config.navigation.length > 0) {
      const firstSection = config.navigation[0].section;
      // Use dynamic first page route that respects localStorage order
      normalizedPath = window.FlexNetSiteConfig.getFirstPageRoute(config, firstSection);
      console.log(`[Router] Redirecting / to ${normalizedPath}`);
    }
    
    console.log(`[Router] Navigating to: ${normalizedPath}`);

    // Get page from localStorage (uncommitted edits + new pages)
    const getPageFromLocalStorage = (routePath) => {
      try {
        const stored = localStorage.getItem('flexnet-admin-state');
        if (stored) {
          const state = JSON.parse(stored);
          // Return page if found (includes edits to existing pages)
          const page = state.pages.find(p => p.route === routePath);
          if (page) return page;
        }
      } catch (e) {
        console.warn('[Router] Failed to read admin state');
      }
      return null;
    };
    
    const localStoragePage = getPageFromLocalStorage(normalizedPath);
    const configRoute = findRoute(normalizedPath, routes);
    
    // localStorage takes priority, then config route
    if (!configRoute && !localStoragePage) {
      console.error(`[Router] Route not found: ${normalizedPath}`);
      return;
    }

    try {
      const version = config.version || '1.0.0';
      let pageContent;
      // localStorage section takes precedence over config section
      let section = localStoragePage ? localStoragePage.section : (configRoute ? configRoute.section : null);

      const loadFromConfigRoute = async () => {
        if (!configRoute) return null;
        if (configRoute.content) {
          console.log(`[Router] Falling back to config content for: ${normalizedPath}`);
          return configRoute.content;
        }
        if (configRoute.view) {
          console.log(`[Router] Falling back to config view for: ${normalizedPath}`);
          const rawHTML = await loadTemplate(configRoute.view, version);
          return extractPageContent(rawHTML);
        }
        return null;
      };
      
      // Priority: localStorage content > localStorage view > config content > config view
      if (localStoragePage && localStoragePage.content) {
        console.log(`[Router] Rendering page content from localStorage: ${normalizedPath}`);
        pageContent = localStoragePage.content;
        section = localStoragePage.section;
      } else if (localStoragePage && localStoragePage.view) {
        console.log(`[Router] Rendering page from localStorage view: ${localStoragePage.view}`);
        try {
          const rawHTML = await loadTemplate(localStoragePage.view, version);
          pageContent = extractPageContent(rawHTML);
          section = localStoragePage.section;
        } catch (error) {
          console.warn(`[Router] localStorage view failed for ${normalizedPath}, using config fallback`);
          pageContent = await loadFromConfigRoute();
          section = configRoute ? configRoute.section : section;
        }
      } else if (configRoute && configRoute.content) {
        console.log(`[Router] Rendering content from config for: ${normalizedPath}`);
        pageContent = configRoute.content;
      } else if (configRoute && configRoute.view) {
        // Load from view file
        const rawHTML = await loadTemplate(configRoute.view, version);
        pageContent = extractPageContent(rawHTML);
      } else {
        console.error(`[Router] No content found for: ${normalizedPath}`);
        return;
      }

      if (!pageContent) {
        console.error(`[Router] Empty content for: ${normalizedPath}`);
        return;
      }
      
      // Get hero for current section (checks localStorage first)
      const hero = getHeroForSection(config, section);
      const heroHTML = hero && hero.content ? hero.content : generateHeroHTML(hero);
      
      // Compose: hero + page content
      const fullContent = heroHTML + '\n' + pageContent;
      
      // Inject composed content and wait for DOM update before emitting event
      injectContent(fullContent, containerId, () => {
        // Scroll to top of page
        window.scrollTo(0, 0);
        
        // Emit routechange AFTER content is in DOM
        emitRouteChange({
          path: normalizedPath,
          section: section,
          label: localStoragePage ? localStoragePage.label : (configRoute ? configRoute.label : ''),
          timestamp: Date.now()
        });

        const duration = performance.now() - startTime;
        console.log(`[Router] Navigation complete: ${duration.toFixed(2)}ms`);
      });

      if (pushToHistory) {
        updateHash(normalizedPath, true);
      }

    } catch (error) {
      console.error(`[Router] Navigation failed:`, error);
    }
  };

  /**
   * Handle click events - intercept internal links
   * @type {(event: Event, routes: Routes[], config: Config, containerId: String) -> void}
   */
  const handleClick = (event, routes, config, containerId) => {
    const link = event.target.closest('a');
    
    if (!link) return;
    
    const href = link.getAttribute('href');
    if (!href) return;
    
    // Allow external links
    if (href.startsWith('http') || href.startsWith('//')) {
      return;
    }
    
    // Handle hash links (already in correct format)
    if (href.startsWith('#/')) {
      event.preventDefault();
      const path = href.slice(1); // Remove #
      navigate(path, routes, config, containerId, true);
      return;
    }
    
    // Handle internal path links (convert to hash)
    if (href.startsWith('/')) {
      event.preventDefault();
      navigate(href, routes, config, containerId, true);
      return;
    }
    
    // Skip anchor links (#section)
    if (href.startsWith('#') && !href.startsWith('#/')) {
      return;
    }
  };

  /**
   * Handle hash change events (back/forward navigation)
   * @type {(routes: Routes[], config: Config, containerId: String) -> void}
   */
  const handleHashChange = (routes, config, containerId) => {
    const path = getPathFromHash();
    navigate(path, routes, config, containerId, false);
  };

  // ============================================================================
  // Router Initialization
  // ============================================================================

  const initRouter = (config, options = {}) => {
    const {
      containerId = 'content',
      enableClickHandling = true,
      enableHashChange = true
    } = options;

    const routes = buildRoutesFromConfig(config);
    console.log(`[Router] Built ${routes.length} routes from configuration`);

    if (enableClickHandling) {
      document.addEventListener('click', (event) => {
        handleClick(event, routes, config, containerId);
      });
    }

    if (enableHashChange) {
      window.addEventListener('hashchange', () => {
        handleHashChange(routes, config, containerId);
      });
    }

    // Get initial path from hash or redirect to hash
    let initialPath = getPathFromHash();
    
    // If no hash, check if there's a pathname (direct URL access) and redirect
    if (initialPath === '/' && window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
      // User accessed /api-reference directly - redirect to hash version
      initialPath = window.location.pathname;
      console.log(`[Router] Converting path to hash: ${initialPath}`);
    }
    
    navigate(initialPath, routes, config, containerId, false);

    return Object.freeze({
      navigate: (path, push = true) => navigate(path, routes, config, containerId, push),
      getRoutes: () => routes,
      clearCache: (pattern) => templateCache.clear(pattern),
      getCacheSize: () => templateCache.size(),
      getPathFromHash,
      pathToHash
    });
  };

  // ============================================================================
  // Module Exports
  // ============================================================================

  const Router = Object.freeze({
    init: initRouter,
    buildRoutesFromConfig,
    findRoute,
    normalizePath,
    loadTemplate,
    navigate,
    generateHeroHTML,
    extractPageContent,
    getPathFromHash,
    pathToHash
  });

  if (typeof window !== 'undefined') {
    window.FlexNetRouter = Router;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Router;
  }

})();
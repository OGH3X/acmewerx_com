const isMinimalRoute = (config, route) => {
  const page = window.FlexNetSiteConfig?.findPageByRoute(config, route);
  return page?.shell === 'minimal';
};

const toHref = (route) => route === '/' ? '#/' : `#${route}`;
const resolveHeaderLink = (item) => (
  item.route === '/unster'
    ? { href: 'https://unsterwerx.com', target: '_blank', rel: 'noopener noreferrer' }
    : { href: toHref(item.route), target: '', rel: '' }
);

const generateNavHTML = (config, currentRoute) => {
  const items = window.FlexNetSiteConfig.getNavigation(config)
    .filter((item) => item.showInHeader && item.route !== '/');

  return items.map((item) => {
    const isActive = item.route === currentRoute;
    const activeClass = isActive ? ' text-white' : '';
    const link = resolveHeaderLink(item);
    const targetAttr = link.target ? ` target="${link.target}"` : '';
    const relAttr = link.rel ? ` rel="${link.rel}"` : '';
    return `<li>
      <a class="font-medium text-sm text-slate-300 hover:text-white mx-4 lg:mx-5 transition duration-150 ease-in-out${activeClass}" href="${link.href}"${targetAttr}${relAttr}>${item.label}</a>
    </li>`;
  }).join('\n');
};

const generateMobileNavHTML = (config) => {
  const items = window.FlexNetSiteConfig.getNavigation(config)
    .filter((item) => item.showInHeader && item.route !== '/');

  return items.map((item) => {
    const link = resolveHeaderLink(item);
    const targetAttr = link.target ? ` target="${link.target}"` : '';
    const relAttr = link.rel ? ` rel="${link.rel}"` : '';
    return `<li>
    <a class="flex font-medium text-sm text-slate-300 hover:text-white py-1.5" href="${link.href}"${targetAttr}${relAttr}>${item.label}</a>
  </li>`;
  }).join('\n');
};

export const renderHeader = (config, currentRoute) => {
  const header = document.getElementById('header');
  if (!header) return;

  if (isMinimalRoute(config, currentRoute)) {
    header.innerHTML = '';
    header.className = 'hidden';
    return;
  }

  header.className = 'absolute w-full z-30';
  header.innerHTML = `
    <div class="max-w-6xl mx-auto px-4 sm:px-6">
      <div class="flex items-center justify-between h-16 md:h-20">
        <div class="flex-1">
          <a class="inline-flex" href="#/" aria-label="${config.brand.name}">
            <img class="max-w-none" src="${config.brand.logo}" width="400" height="216" alt="${config.brand.logoAlt}">
          </a>
        </div>

        <nav class="hidden md:flex md:grow">
          <ul class="flex grow justify-center flex-wrap items-center">
            ${generateNavHTML(config, currentRoute)}
          </ul>
        </nav>

        <ul class="flex-1 hidden md:flex justify-end items-center">
          <li>
            <a class="font-medium text-sm text-slate-300 hover:text-white whitespace-nowrap transition duration-150 ease-in-out" href="#/signin">CLIENT LOGIN</a>
          </li>
        </ul>

        <div class="md:hidden flex items-center ml-4">
          <button id="mobile-nav-toggle" class="group inline-flex w-8 h-8 text-slate-300 hover:text-white text-center items-center justify-center transition" aria-controls="mobile-nav" aria-expanded="false">
            <span class="sr-only">Menu</span>
            <svg class="w-4 h-4 fill-current pointer-events-none" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
              <rect class="origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] -translate-y-[5px]" y="7" width="16" height="2" rx="1"></rect>
              <rect class="origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.8)]" y="7" width="16" height="2" rx="1"></rect>
              <rect class="origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] translate-y-[5px]" y="7" width="16" height="2" rx="1"></rect>
            </svg>
          </button>
        </div>
      </div>
    </div>
    <nav id="mobile-nav" class="hidden absolute top-full z-20 left-0 w-full px-4 sm:px-6">
      <ul class="border border-transparent [background:linear-gradient(var(--color-slate-900),var(--color-slate-900))_padding-box,conic-gradient(var(--color-slate-400),var(--color-slate-700)_25%,var(--color-slate-700)_75%,var(--color-slate-400)_100%)_border-box] rounded-lg px-4 py-1.5">
        ${generateMobileNavHTML(config)}
        <li>
          <a class="flex font-medium text-sm text-slate-300 hover:text-white py-1.5" href="#/signin">CLIENT LOGIN</a>
        </li>
      </ul>
    </nav>
  `.trim();
};

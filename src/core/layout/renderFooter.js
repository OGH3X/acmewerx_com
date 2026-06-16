const toHref = (route) => route.startsWith('/') ? `#${route}` : route;

const isMinimalRoute = (config, route) => {
  const page = window.FlexNetSiteConfig?.findPageByRoute(config, route);
  return page?.shell === 'minimal';
};

const socialIcon = (icon) => {
  if (icon === 'linkedin') {
    return `<svg class="w-8 h-8 fill-current" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 8.977v14.046c0 .529-.43.977-.96.977H8.96c-.53 0-.96-.448-.96-.977V8.977c0-.529.43-.977.96-.977h14.08c.53 0 .96.448.96.977zM11.52 21.063V12.97h-2.95v8.093h2.95zm-1.478-9.2c1.03 0 1.67-.682 1.67-1.54-.019-.872-.64-1.538-1.648-1.538S8.39 9.451 8.39 10.323c0 .858.644 1.54 1.634 1.54h.02zm11.958 9.2v-4.64c0-2.725-1.456-3.994-3.397-3.994-1.567 0-2.267.862-2.659 1.469v-1.26h-2.95c.039.83 0 8.093 0 8.093h2.95v-4.518c0-.265.02-.53.1-.72.216-.53.71-1.077 1.536-1.077 1.085 0 1.517.827 1.517 2.04v4.275h2.95z"/>
    </svg>`;
  }

  return `<svg class="w-8 h-8 fill-current" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
    <path d="m13.063 9 3.495 4.475L20.601 9h2.454l-5.359 5.931L24 23h-4.938l-3.866-4.893L10.771 23H8.316l5.735-6.342L8 9h5.063Zm-.74 1.347h-1.457l8.875 11.232h1.36l-8.778-11.232Z" />
  </svg>`;
};

const linkList = (items) => items.map((item) => `<li>
  <a class="text-slate-400 hover:text-slate-200 transition duration-150 ease-in-out" href="${toHref(item.url)}">${item.label}</a>
</li>`).join('\n');

export const renderFooter = (config, currentRoute) => {
  const footer = document.getElementById('footer');
  if (!footer) return;

  if (isMinimalRoute(config, currentRoute)) {
    footer.innerHTML = '';
    footer.className = 'hidden';
    return;
  }

  footer.className = '';
  footer.innerHTML = `
    <div class="max-w-6xl mx-auto px-4 sm:px-6">
      <div class="grid sm:grid-cols-12 gap-8 py-8 md:py-12">
        <div class="sm:col-span-12 lg:col-span-4 order-1 lg:order-none">
          <div class="h-full flex flex-col sm:flex-row lg:flex-col justify-between">
            <div class="mb-4 sm:mb-0">
              <div class="mb-4">
                <a class="inline-flex" href="#/" aria-label="${config.brand.name}">
                  <img src="/public/assets/images/logo.svg" width="180" height="97" alt="${config.brand.logoAlt}">
                </a>
              </div>
              <div class="text-sm text-slate-300">
                ${config.footer.copyright}
                <p>${config.footer.duns}</p>
              </div>
            </div>
            <ul class="flex">
              ${config.footer.social.map((item, index) => `<li${index > 0 ? ' class="ml-2"' : ''}>
                <a class="flex justify-center items-center text-purple-500 hover:text-purple-400 transition duration-150 ease-in-out" target="_blank" rel="noopener noreferrer" href="${item.url}" aria-label="${item.label}">
                  ${socialIcon(item.icon)}
                </a>
              </li>`).join('\n')}
            </ul>
          </div>
        </div>

        <div class="sm:col-span-6 md:col-span-3 lg:col-span-2">
          <h6 class="text-sm text-slate-50 font-medium mb-2">Products</h6>
          <ul class="text-sm space-y-2">
            ${linkList(config.footer.products)}
          </ul>
        </div>

        <div class="sm:col-span-6 md:col-span-3 lg:col-span-2">
          <h6 class="text-sm text-slate-50 font-medium mb-2">Company</h6>
          <ul class="text-sm space-y-2">
            ${linkList(config.footer.company)}
          </ul>
        </div>

        <div class="sm:col-span-6 md:col-span-3 lg:col-span-3">
          <div class="relative w-full h-64 md:h-auto overflow-hidden">
            <img class="absolute bottom-0 left-1/2 -translate-x-1/2 mx-auto max-w-none md:relative md:left-0 md:translate-x-0" src="${config.footer.featureImage}" width="290" height="230" alt="ACMEWERX feature">
          </div>
        </div>
      </div>
    </div>
  `.trim();
};

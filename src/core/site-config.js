// ACMEWERX FlexNet Site Configuration

const siteConfig = Object.freeze({
  version: '1.0.0',
  brand: Object.freeze({
    name: 'ACMEWERX',
    title: 'ACMEWERX',
    tagline: 'Architected for certainty. Engineered for outcomes.',
    logo: '/public/assets/images/logo.png',
    logoAlt: 'ACMEWERX'
  }),
  navigation: Object.freeze([
    Object.freeze({ label: 'HOME', route: '/', section: 'primary', defaultRoute: '/', showInHeader: true }),
    Object.freeze({ label: 'ABOUT US', route: '/about', section: 'primary', defaultRoute: '/about', showInHeader: true }),
    Object.freeze({ label: 'SERVICES', route: '/services', section: 'primary', defaultRoute: '/services', showInHeader: true }),
    Object.freeze({ label: 'ACMEWERX LABS', route: '/acmewerx-labs', section: 'primary', defaultRoute: '/acmewerx-labs', showInHeader: true }),
    Object.freeze({ label: 'UNSTERWERX', route: '/unster', section: 'primary', defaultRoute: '/unster', showInHeader: true }),
    Object.freeze({ label: 'CLIENT LOGIN', route: '/signin', section: 'account', defaultRoute: '/signin', showInHeader: false })
  ]),
  sections: Object.freeze({
    primary: Object.freeze({
      hero: null,
      pages: Object.freeze([
        Object.freeze({ label: 'Home', route: '/', view: '/public/views/home/index.html', shell: 'default' }),
        Object.freeze({ label: 'About Us', route: '/about', view: '/public/views/about/index.html', shell: 'default' }),
        Object.freeze({ label: 'Services', route: '/services', view: '/public/views/services/index.html', shell: 'default' }),
        Object.freeze({ label: 'ACMEWERX Labs', route: '/acmewerx-labs', view: '/public/views/acmewerx-labs/index.html', shell: 'default' }),
        Object.freeze({ label: 'UNSTERWERX', route: '/unster', view: '/public/views/unster/index.html', shell: 'default' })
      ])
    }),
    account: Object.freeze({
      hero: null,
      pages: Object.freeze([
        Object.freeze({ label: 'Sign In', route: '/signin', view: '/public/views/signin/index.html', shell: 'minimal' }),
        Object.freeze({ label: 'Sign Up', route: '/signup', view: '/public/views/signup/index.html', shell: 'minimal' }),
        Object.freeze({ label: 'Reset Password', route: '/reset-password', view: '/public/views/reset-password/index.html', shell: 'minimal' })
      ])
    })
  }),
  footer: Object.freeze({
    copyright: '© ACMEWERX - All rights reserved.',
    duns: 'D-U-N-S® Number: 114669392',
    featureImage: '/public/assets/images/feature-image-01.jpeg',
    products: Object.freeze([
      Object.freeze({ label: 'Zero-Trust', url: '/acmewerx-labs' }),
      Object.freeze({ label: 'AI-READY', url: '/acmewerx-labs' }),
      Object.freeze({ label: 'Programmable COTS', url: '/acmewerx-labs' }),
      Object.freeze({ label: 'Our Method', url: '/services' })
    ]),
    company: Object.freeze([
      Object.freeze({ label: 'About us', url: '/about' }),
      Object.freeze({ label: 'Our Services', url: '/services' }),
      Object.freeze({ label: 'ACMEWERX LABS', url: '/acmewerx-labs' }),
      Object.freeze({ label: 'Careers', url: '/about' })
    ]),
    social: Object.freeze([
      Object.freeze({ label: 'Twitter', url: 'https://x.com/ACMEWERX', icon: 'twitter' }),
      Object.freeze({ label: 'LinkedIn', url: 'https://www.linkedin.com/company/acmewerx/', icon: 'linkedin' })
    ])
  })
});

const getVersion = (config) => config.version;

const getNavigation = (config) => config.navigation;

const getAllSections = (config) => Object.keys(config.sections);

const getSectionPages = (config, section) => config.sections[section]?.pages || Object.freeze([]);

const getSectionHero = (config, section) => config.sections[section]?.hero || null;

const getFooter = (config) => config.footer;

const findPageByRoute = (config, route) => {
  const normalizedRoute = route === '' ? '/' : route;

  for (const section of getAllSections(config)) {
    const page = getSectionPages(config, section).find((entry) => entry.route === normalizedRoute);
    if (page) return page;
  }

  return null;
};

const findSectionByRoute = (config, route) => {
  const normalizedRoute = route === '' ? '/' : route;

  for (const section of getAllSections(config)) {
    const page = getSectionPages(config, section).find((entry) => entry.route === normalizedRoute);
    if (page) return section;
  }

  return null;
};

const getDefaultRoute = (config, section = 'primary') => {
  const navigationItem = config.navigation.find((item) => item.section === section);
  return navigationItem?.defaultRoute || '/';
};

const getFirstPageRoute = (config, section = 'primary') => {
  const pages = getSectionPages(config, section);
  return pages[0]?.route || getDefaultRoute(config, section);
};

const buildRoutes = (config) => {
  const routes = [];

  for (const section of getAllSections(config)) {
    for (const page of getSectionPages(config, section)) {
      routes.push(Object.freeze({
        path: page.route,
        section,
        label: page.label,
        view: page.view,
        content: page.content || null
      }));
    }
  }

  return Object.freeze(routes);
};

const SiteConfig = Object.freeze({
  config: siteConfig,
  getVersion,
  getNavigation,
  getAllSections,
  getSectionPages,
  getSectionHero,
  getFooter,
  findPageByRoute,
  findSectionByRoute,
  getDefaultRoute,
  getFirstPageRoute,
  buildRoutes
});

if (typeof window !== 'undefined') {
  window.FlexNetSiteConfig = SiteConfig;
}

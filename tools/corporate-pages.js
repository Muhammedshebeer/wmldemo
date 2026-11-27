const { images, services, industries, additionalServices, retiredServices } = require('./corporate-content');

const legalName = 'SERVTECH WEIGHTS & MEASUREMENT LABORATORY (B.R) (L.L.C)';
const quoteUrl = 'request-for-quotation.html';
const eiacUrl = 'https://eiac.gov.ae/directory-details/?ID=10&tc=dSuFmLlRD9RjohVy5LTJKqffxwMT0o17390995661739099566';
const mapQuery = encodeURIComponent('247/106 Al Qusais Industrial Area 4 Dubai');
const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + mapQuery;
const mapEmbedUrl = 'https://www.google.com/maps?q=' + mapQuery + '&output=embed';
const accreditation = 'EIAC accredits WML as a calibration laboratory under ISO/IEC 17025:2017 for the activities listed in its accredited scope.';
const profile = 'Established in Dubai in 1991, Servtech WML provides instrumentation and calibration, industrial instruments supply and rental, and technical manpower to industrial, commercial, infrastructure and engineering customers across the UAE. Our team supports operational, maintenance and project requirements.';
const divisions = services.map(service => [service.title, service.summary, service.slug + '.html']);
const mainLinks = [
  ['Home', 'index.html'], ['About', 'about-us.html'], ['Services', 'services.html'],
  ['Industries', 'industries.html'], ['Shop', 'shop-instrumentation-division.html'], ['Clients', 'clients.html'],
  ['Careers', 'careers.html'], ['Contact', 'contact.html']
];
const serviceLinks = services.map(service => [service.title, service.slug + '.html']);
const industryNames = {
  'oil-and-gas': 'Oil & Gas', power: 'Power Generation', 'water-and-sewage': 'Water & Sewage',
  'chemical-processing': 'Chemical Processing', 'food-and-beverage': 'Food & Beverage',
  'medical-and-pharmaceutical': 'Medical & Pharmaceutical', 'metals-and-manufacturing': 'Metals & Manufacturing'
};
const clientLogos = [
  ['enoc', 'ENOC'], ['adwea', 'Abu Dhabi Water & Electricity Authority'], ['sewa', 'Sharjah Electricity & Water Authority'], ['siemens', 'Siemens'], ['adnoc', 'ADNOC'],
  ['dewa', 'Dubai Electricity & Water Authority'], ['adma', 'ADMA'], ['ipc', 'IPC'], ['crest', 'Green and gold crest'], ['dugas', 'DUGAS'],
  ['sergas', 'Sergas Group'], ['ogasco', 'OGASCO'], ['control-applications-emirates', 'Control & Applications Emirates'], ['galfar', 'Galfar'], ['crescent-petroleum', 'Crescent Petroleum'],
  ['stevin-rock', 'Stevin Rock'], ['zenith', 'Zenith Oilfield Technology'], ['dana-gas', 'Dana Gas'], ['american-hospital-dubai', 'American Hospital Dubai'], ['red-monogram', 'Red monogram logo']
];
const galleries = [
  ['Industrial Calibration', 'dimension', 'Dimensional measurement equipment'],
  ['Industrial Calibration', 'pressure', 'Analogue pressure gauge'],
  ['Industrial Calibration', 'weights', 'Reference weights and weighing equipment'],
  ['Electrical Testing', 'electrical', 'Electrical measurement and reference instruments'],
  ['Instrumentation Projects', 'flow', 'Flow instrument examples'],
  ['Instrumentation Projects', 'level', 'Level measurement instruments']
];

function pageImageKey(page) {
  const service = services.find(item => item.slug === page.slug);
  const industry = industries.find(item => item[4] === page.slug);
  const pagePhotos = {
    'about-us':'power', accreditations:'calibration-services', careers:'technical-manpower-amc',
    'about-4':'aboutLab', 'request-for-quotation':'instrumentation-industrial-supply',
    resources:'electrical', clients:'metals', 'about-5-1':'pressure'
  };
  return service?.image || industry?.[2] || pagePhotos[page.slug];
}

function createCorporatePages({ esc, img, logo, contentHtml, serviceImages, asset, publicSlug, breadcrumbs, seoHead }) {
  const link = (text, href, className = '') => `<a${className ? ` class="${className}"` : ''} href="${esc(href)}">${esc(text)}</a>`;
  const links = items => `<ul class="link-list">${items.map(([title, href]) => `<li>${link(title, href)}</li>`).join('')}</ul>`;
  const list = items => `<ul>${items.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
  const button = (text, href, variant = '') => link(text, href, `button${variant ? ' button--' + variant : ''}`);
  const arrow = (text, href, context) => `<a class="text-link" href="${esc(href)}"${context ? ` aria-label="${esc(text + ' — ' + context)}"` : ''}>${esc(text)} <span aria-hidden="true">→</span></a>`;
  const picture = (key, attributes = '') => img(images[key][0], images[key][1], attributes);
  const quote = slug => quoteUrl + (slug ? '?service=' + slug : '');
  const faq = items => `<div class="faq">${items.map(([question, answer]) => `<details><summary>${esc(question)}</summary><p>${answer}</p></details>`).join('')}</div>`;
  const section = (content, theme = '') => `<section class="section${theme ? ' ' + theme : ''}"><div class="wrap">${content}</div></section>`;
  const contact = () => `<address><strong>${esc(legalName)}</strong><br>247/106, Al Qusais Industrial Area No. 4<br>Behind Galadari Motor Driving Centre<br>Dubai, United Arab Emirates<br>PO Box 60963</address><p>${link('+971 4 272 4034', 'tel:+97142724034')}<br>${link('info@wml.ae', 'mailto:info@wml.ae')}</p>`;

  function header(page) {
    const slug = publicSlug(page.slug);
    const nav = mainLinks.map(([title, href]) => {
      const active = href === slug + '.html';
      const top = `<a href="${href}"${active ? ' aria-current="page"' : ''}>${title}</a>`;
      if (href !== 'services.html') return `<li>${top}</li>`;
      return `<li class="services-nav"><details id="services-menu"><summary${active || services.some(service => service.slug === slug) ? ' class="current"' : ''}>Services <span class="chevron" aria-hidden="true"></span></summary><div class="services-dropdown">${link('All services', 'services.html', 'all-services')}${links(serviceLinks)}</div></details></li>`;
    }).join('');
    return `<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <div class="utility"><div class="wrap"><span>Dubai, United Arab Emirates</span><div>${link('info@wml.ae', 'mailto:info@wml.ae')}${link('+971 4 272 4034', 'tel:+97142724034')}</div></div></div>
  <div class="nav-shell"><div class="wrap nav-inner">
    <a class="brand" href="index.html">${img(logo.split('/').pop(), '')}<span><strong>Servtech WML</strong><small>Weights &amp; Measurement Laboratory</small></span></a>
    <button class="menu-toggle" type="button" aria-label="Open menu" aria-controls="main-navigation" aria-expanded="false"><span class="menu-label">Menu</span><span class="menu-icon" aria-hidden="true"></span></button>
    <nav id="main-navigation" class="main-nav" aria-label="Main navigation"><ul>${nav}</ul></nav>
    ${button('Request a Quote', quoteUrl, 'header')}
  </div></div>
</header>`;
  }


  function footer() {
    return `<footer class="site-footer"><div class="wrap footer-grid">
  <div><a class="brand" href="index.html">${img(logo.split('/').pop(), '')}<span><strong>Servtech WML</strong><small>Weights &amp; Measurement Laboratory</small></span></a>${contact()}${link('Directions in Google Maps', mapUrl)}
    <nav class="footer-social" aria-label="Social media">${link('LinkedIn', 'https://www.linkedin.com/company/90937817/')}${link('Instagram', 'https://www.instagram.com/servtech_wml/')}${link('Facebook', 'https://www.facebook.com/profile.php?id=100083346738167')}${link('Pinterest', 'https://www.pinterest.com/sales_instrumentation/')}</nav></div>
  <div><h2>Quick links</h2>${links([...mainLinks.slice(1), ['Accreditations', 'accreditations.html'], ['Request a Quote', quoteUrl]])}</div>
  <div><h2>Our business divisions</h2>${links(divisions.map(([title, , href]) => [title, href]))}<p>${link('All services', 'services.html')}</p></div>
</div><div class="wrap footer-bottom"><span>© ${esc(legalName)}. All rights reserved.</span><nav aria-label="Legal">${link('Privacy Policy', 'privacy-policy.html')}${link('Terms & Conditions', 'terms.html')}</nav></div></footer>`;
  }

  function enquiry(slug, home = false) {
    return `<section class="enquiry${home ? " home-enquiry" : ""}"${home ? " data-reveal" : ""}><div class="wrap"><div><h2>${home ? "LOOKING FOR RELIABLE CALIBRATION &amp; ENGINEERING SOLUTIONS?" : "Discuss your requirement with WML"}</h2><p>Connect with our technical team for professional assistance and competitive quotations.</p></div><div class="actions">${button("Request a Quote", quote(slug), "light")}${button("Contact Us", "contact.html", "outline")}</div></div></section>`;
  }

  function serviceCards() {
    return `<div class="card-grid service-grid">${services.map(service => {
      const href = service.slug + '.html';
      return `<article class="card"><div class="card-photo">${picture(service.image, 'loading="lazy"')}</div><div class="card-copy"><h3>${link(service.title, href)}</h3><p>${esc(service.summary)}</p>${arrow('Explore service', href, service.title)}</div></article>`;
    }).join('')}</div>`;
  }

  function additionalServiceContent() {
    return `<div id="additional-technical-services" class="service-categories-title">
      <h2>Additional Technical Support</h2><p>${esc(additionalServices.intro)}</p>
      <div class="card-grid">${additionalServices.groups.map(group => `<article class="info-panel"><h3>${esc(group.heading)}</h3>${list(group.items)}</article>`).join('')}</div>
      <p class="more-industries">${esc(additionalServices.note)}</p>
    </div>`;
  }

  function industryCards(items) {
    return `<div class="card-grid industry-card-grid">${items.map(([title, description, image, , slug]) => `<a class="card industry-card" href="${slug}.html"><div class="card-photo">${picture(image, 'loading="lazy"')}</div><div class="card-copy"><h3>${esc(title)}</h3><p>${esc(description)}</p><span class="industry-card-arrow" aria-hidden="true">→</span></div></a>`).join('')}</div>`;
  }

  function industryPage(industry) {
    const [, , image, related] = industry;
    const descriptions = {
      "industry-oil-and-gas": "Oil and gas operations rely on pressure, temperature and flow measurements throughout production, processing and distribution. Servtech WML supports instrument calibration, equipment supply and rental enquiries for routine maintenance, shutdowns and site projects.",
      "industry-petrochemical": "Petrochemical facilities use process instruments to monitor changing conditions across production and utility systems. Servtech WML helps customers review calibration, instrument replacement and technical support requirements for maintenance and planned shutdown work.",
      "industry-power-utilities": "Power stations and utility facilities depend on electrical and process measurements to assess equipment performance and plan maintenance. Servtech WML supports calibration, industrial instrument supply and technical manpower enquiries for operating plants and project teams.",
      "industry-water-wastewater": "Water treatment, distribution and wastewater systems use flow, level and pressure instruments to monitor their processes. Servtech WML supports measurement equipment, calibration and maintenance enquiries for treatment facilities, pumping stations and associated utilities.",
      "industry-marine-industrial": "Marine and industrial projects require dependable measuring instruments and coordinated technical support for maintenance and site activities. Servtech WML reviews instrument calibration, equipment supply and personnel requirements against the project scope and working conditions.",
      "industry-aviation": "Aviation ground operations and maintenance workshops use measuring instruments to check equipment and support technical work. Servtech WML reviews calibration enquiries for ground-use instruments, with the applicable parameters, method and scope confirmed before quotation.",
      "industry-manufacturing": "Manufacturing teams use weighing, dimensional, torque and process measurements to monitor production and inspect equipment. Servtech WML supports calibration, replacement instrument supply and technical manpower requirements for factory operations and planned maintenance.",
      "industry-construction-infrastructure": "Construction and infrastructure projects use instruments during installation, testing and commissioning of site systems. Servtech WML supports instrument selection, equipment procurement and technical personnel enquiries to help project teams plan their measurement and handover requirements.",
      "industry-hospitality-hotels": "Hotels rely on temperature and weighing instruments in kitchens, alongside building controls and metering equipment for facility operations. Servtech WML reviews calibration and technical support enquiries for hospitality equipment, HVAC instrumentation and energy measurement.",
      "industry-facilities-management": "Facilities management teams monitor building systems, plan maintenance and coordinate work across multiple assets. Servtech WML supports enquiries for measuring instruments, BMS and BTU metering, equipment rental and technical personnel for scheduled site activities.",
      "industry-commercial-buildings": "Commercial buildings use energy meters, BTU meters and control instruments to monitor building services and support maintenance planning. Servtech WML reviews equipment supply, calibration and technical support requirements for metering, BMS and HVAC instrumentation."
};
    const applications = {
      'industry-oil-and-gas': ['Pressure and flow measurement for process and utility instruments', 'Valve inspection and testing requirements', 'Instrument supply and rental for planned maintenance'],
      'industry-petrochemical': ['Process instrument selection and replacement', 'Pressure testing and valve service requirements', 'Instrumentation support for maintenance and shutdown work'],
      'industry-power-utilities': ['Electrical measuring instruments and plant instrumentation', 'Boiler and heat recovery support enquiries', 'Technical personnel for maintenance and project work'],
      'industry-water-wastewater': ['Flow and level instrument measurement', 'Pressure instruments for treatment and distribution systems', 'Valve service and instrument replacement requirements'],
      'industry-marine-industrial': ['Instrument calibration for marine and industrial equipment', 'Valve testing and maintenance requirements', 'Technical personnel for site and project activities'],
      'industry-aviation': ['Calibration of ground-use measuring instruments', 'Review of instrument parameters against the applicable calibration scope', 'Rental equipment enquiries for measurement work'],
      'industry-manufacturing': ['Weighing, dimensional and torque instrument calibration', 'Process measurement equipment for production and maintenance', 'Instrument supply and technical maintenance personnel'],
      'industry-construction-infrastructure': ['Instrument selection and procurement for site systems', 'Testing and commissioning support enquiries', 'Technical personnel for installation and project activities'],
      'industry-hospitality-hotels': ['Kitchen temperature and weighing instrument calibration enquiries', 'Building controls and energy metering requirements', 'HVAC and facility maintenance support enquiries'],
      'industry-facilities-management': ['BMS inspection and BTU metering requirements', 'Electrical measuring equipment and testing enquiries', 'Technical personnel for planned facility maintenance'],
      'industry-commercial-buildings': ['Energy and BTU measurement requirements', 'BMS inspection and building instrumentation', 'HVAC instrumentation and technical maintenance support']
    };
    return section(`<div class="industry-detail">
      <div class="service-introduction">
        <div class="service-introduction-copy"><h2>Measurement and technical support</h2><p>${esc(descriptions[image])}</p>
          <div class="actions">${button('Request a Quote', quoteUrl)}${arrow('Contact our team', 'contact.html')}</div>
        </div>
        <nav class="detail-contents" aria-label="On this page"><h2>On this page</h2>${links([["Industry applications","#industry-applications"],["Planning your enquiry","#industry-enquiry"],["Services for this industry","#industry-services"]])}<p>${link("View all industries","industries.html")}</p></nav>
      </div>
      <div class="industry-application-grid">
        <section class="info-panel" id="industry-applications"><h2>Industry applications</h2>${list(applications[image])}</section>
        <section class="info-panel" id="industry-enquiry"><h2>Planning your enquiry</h2><p>Send your equipment list, make and model, measurement ranges, quantities, site location and preferred dates. Include any required standards, acceptance criteria or reporting requirements.</p><p>The technical team will confirm scope, availability and documentation for your job. Accredited calibration is subject to the specific instrument and parameter being included in WML’s approved scope.</p></section>
      </div>
      <section class="industry-related-services" id="industry-services"><h2>Services for this industry</h2><div class="card-grid">${related.map(index => {
        const service = services[index];
        return `<article class="card"><div class="card-copy"><h3>${link(service.title, service.slug + '.html')}</h3><p>${esc(service.summary)}</p>${arrow('Explore service', service.slug + '.html', service.title)}</div></article>`;
      }).join('')}</div></section>
      <p>${arrow('View all industries', 'industries.html')}</p>
    </div>`);
  }

  function clientLogoGrid(home = false) {
    if (home) return `<ul class="client-logo-grid" role="list" aria-label="Client logos">
      <li><img src="assets/images/clients/emaar.webp" alt="EMAAR"
               width="114" height="32" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/stevin-rock.webp" alt="Stevin Rock"
               width="166" height="67" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/dewa.webp" alt="Dubai Electricity &amp; Water Authority"
               width="145" height="60" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/emirates-catering.webp" alt="Emirates Flight Catering"
               width="125" height="75" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/adnoc.webp" alt="ADNOC"
               width="52" height="78" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/sewa.webp" alt="Sharjah Electricity &amp; Water Authority"
               width="81" height="75" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/enoc.webp" alt="ENOC"
               width="54" height="76" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/ega.webp" alt="Emirates Global Aluminium"
               width="164" height="86" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/dubai-refreshment.webp" alt="Dubai Refreshment"
               width="442" height="292" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/etihad-water-electricity.webp" alt="Etihad Water &amp; Electricity"
               width="189" height="57" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/haimo-international.webp" alt="Haimo International FZE"
               width="173" height="69" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/binghatti.webp" alt="Binghatti"
               width="274" height="66" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/rta.webp" alt="Roads &amp; Transport Authority (RTA)"
               width="238" height="65" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/elsewedy.png" alt="Elsewedy Power"
               width="341" height="42" loading="lazy" decoding="async"></li>
      <li><img src="assets/images/clients/lootah-bc-gas.webp" alt="Lootah BC Gas LLC"
               width="128" height="77" loading="lazy" decoding="async"></li>
    </ul>`;
    return `<ul class="client-logo-grid" role="list" aria-label="Client logos">
      ${clientLogos.map(([slug, label]) => `<li>${img('clients/' + slug + '.webp', label, 'loading="lazy" decoding="async"')}</li>`).join('')}
    </ul>`;
  }

  function home() {
    const [oil, water, manufacturing] = [industries[0], industries[3], industries[6]];
    const industryLinks = [
      [manufacturing, 'metals', 'From production lines to plant maintenance, WML supports the instruments that measure dimensions, temperature, pressure and weight.', ['Dimensional measurement', 'Production & maintenance']],
      [oil, 'industry-oil-and-gas', 'Calibration, instrument supply and technical personnel for process operations, planned maintenance and shutdown requirements.', ['Process instrumentation', 'Shutdown support']],
      [water, 'water', 'Measurement support for treatment plants and utility networks, covering flow, level, pressure and water analysis instruments.', ['Flow & level', 'Water analysis']]
    ];
    const highlights = [
      ['M12 21s6-5.1 6-11a6 6 0 0 0-12 0c0 5.9 6 11 6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z', 'UAE presence since 1991', 'A Dubai-based technical team supporting industrial and commercial customers across the UAE.'],
      ['M9 3h6m-5 0v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3m-6 11h8', 'Laboratory and site support', 'Discuss the right service location for your instrument, operating conditions and schedule.'],
      ['m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5M12 12v9', 'Engineering and maintenance', 'Coordinate industrial instrument supply and rental, maintenance and technical manpower through one team.'],
      ['M4 5h16v11h-7l-4 4v-4H4V5Zm4 4h8m-8 3h5', 'Scope and documentation', 'Our team coordinates technical review, quotations and the documentation for your equipment.']
    ];
    return `<section class="home-hero" aria-labelledby="hero-title">
      <div class="hero-media" aria-hidden="true"><img class="hero-poster" src="assets/images/wml-hero-12s-poster.webp" alt="" width="1280" height="540" fetchpriority="high"><video class="hero-video" id="hero-video" autoplay muted loop playsinline preload="none" poster="assets/images/wml-hero-12s-poster.webp" width="1280" height="540" data-src="assets/video/wml-hero-12s.mp4"></video></div>
      <div class="hero-overlay" aria-hidden="true"></div>
      <div class="wrap hero-inner"><div class="hero-composition">
        <div class="hero-heading"><p class="eyebrow">Servtech WML &middot; Dubai, UAE</p><h1 id="hero-title">Calibration and Technical services <span>across the UAE</span></h1></div>
        <div class="hero-introduction"><p>Laboratory and on-site calibration, industrial instrument supply and rental, and technical manpower for projects and operations.</p><div class="actions">${button('Request a Quote', quoteUrl)}${button('Explore Our Services', 'services.html', 'hero-secondary')}</div>${arrow('Contact Our Team', 'contact.html')}</div>
      </div><button class="hero-video-toggle" type="button" aria-controls="hero-video" aria-label="Play background video" hidden>Play video</button></div>
    </section>
    <div class="fact-bar"><ul class="wrap fact-grid"><li>Established in <strong>1991</strong></li><li>Laboratory &amp; On-Site Services</li><li>Serving Customers Across the UAE</li><li>${link('EIAC Calibration Accreditation', 'accreditations.html')}</li></ul></div>
    <section class="section home-story"><div class="wrap"><div class="story-panel intro-split">
      <figure class="feature-photo">${picture('aboutLab', 'loading="lazy"')}</figure>
      <div><p class="eyebrow">About Servtech WML</p><h2>Technical services from Dubai since 1991</h2><p>${profile}</p><ul class="check-list"><li>Laboratory and on-site calibration</li><li>Industrial instrumentation</li><li>Testing and inspection</li><li>Engineering and technical support</li></ul>${arrow('Learn About WML', 'about-us.html')}</div>
    </div></div></section>
    <section class="section home-divisions"><div class="wrap">
      <div class="centered-heading" data-reveal><h2>Explore our services</h2><p>Find calibration, instrumentation and engineering support for your equipment or facility.</p></div>
      <div class="division-explorer">${services.map((service, index) => `<details class="division-item" name="wml-divisions"${index === 0 ? ' open' : ''}><summary>${esc(service.title)}<span class="division-toggle" aria-hidden="true"></span></summary><div class="division-content"><figure class="division-photo">${picture(service.image, 'loading="lazy"')}</figure><p>${esc(service.summary)}</p>${button('Explore service', service.slug + '.html')}</div></details>`).join('')}<div class="division-all">${button('View all services', 'services.html')}</div></div>
    </div></section>
<section class="section why wml-why" aria-labelledby="wml-why-title">
  <div class="wrap">
    <div class="wml-why__opening">
      <div class="wml-why__intro"><h2 id="wml-why-title">Why choose Servtech WML?</h2><p>Our Dubai technical team has supported industrial and commercial customers across the UAE since 1991.</p></div>
      <div class="wml-why__panel">
        <h3>Company statistics</h3>
        <div class="wml-why__scale" aria-hidden="true"></div>
        <dl class="wml-why__metrics">
      <div class="wml-why__metric"><dt>Years of experience</dt><dd><span data-stat-count="30" aria-hidden="true">30</span><span aria-hidden="true">+</span><span class="visually-hidden">More than 30 years</span></dd></div>
      <div class="wml-why__metric"><dt>Established in Dubai</dt><dd>1991</dd></div>
      <div class="wml-why__metric"><dt>Core services</dt><dd><span data-stat-count="3" aria-hidden="true">3</span><span class="visually-hidden">3</span></dd></div>
      <div class="wml-why__metric"><dt>Industries we serve</dt><dd><span data-stat-count="11" aria-hidden="true">11</span><span class="visually-hidden">11</span></dd></div>
    </dl>
      </div>
    </div>
    <div class="wml-why__features"><div><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6-5.1 6-11a6 6 0 0 0-12 0c0 5.9 6 11 6 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/></svg><h3>UAE presence since 1991</h3><p>A Dubai-based technical team supporting industrial and commercial customers across the UAE.</p></div><div><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6m-5 0v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3m-6 11h8"/></svg><h3>Laboratory and site support</h3><p>Discuss the right service location for your instrument, operating conditions and schedule.</p></div><div><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5M12 12v9"/></svg><h3>Engineering and maintenance</h3><p>Coordinate industrial instrument supply and rental, maintenance and technical manpower through one team.</p></div><div><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11h-7l-4 4v-4H4V5Zm4 4h8m-8 3h5"/></svg><h3>Scope and documentation</h3><p>Our team coordinates technical review, quotations and the documentation for your equipment.</p></div></div>
  </div>
</section>
    <section class="section home-industry-section industry-showcase" aria-labelledby="home-industries-title"><div class="wrap">
      <div class="industry-showcase-heading"><div><p class="eyebrow">Expertise across sectors</p><h2 id="home-industries-title">Industries we serve</h2></div><div class="industry-showcase-intro"><p>Every industry measures something different. We bring calibration, instrumentation and technical support together to meet the needs of your equipment, process and site.</p>${link('View all industries', 'industries.html', 'industry-gallery-all')}</div></div>
      <div class="industry-showcase-grid">${industryLinks.map(([[title, , , , legacy], image, summary, applications], index) => `<article class="industry-spotlight${index === 0 ? ' industry-spotlight--feature' : ''}"><div class="industry-spotlight-photo">${picture(image, 'loading="lazy"')}</div><div class="industry-spotlight-copy"><p class="industry-spotlight-kicker">${index === 0 ? 'Precision in production' : index === 1 ? 'Confidence in every process' : 'Supporting essential utilities'}</p><h3>${esc(title)}</h3><p class="industry-spotlight-summary">${esc(summary)}</p><ul class="industry-applications" aria-label="${esc(title)} applications">${applications.map(application => `<li>${esc(application)}</li>`).join('')}</ul>${link('Explore ' + title, legacy + '.html', 'industry-spotlight-link')}</div></article>`).join('')}</div>
    </div></section>
    <section class="section tinted"><div class="wrap split home-accreditation" data-reveal><div><h2>Accreditations &amp; Quality</h2><p>${accreditation}</p></div><div class="info-panel"><h3>EIAC calibration scope</h3><p>Check WML’s EIAC listing for active calibration activities, methods and locations.</p></div></div></section>
    <section class="section home-clients"><div class="wrap" data-reveal><div class="section-head"><div><h2>Our Clients</h2><p>Explore the industrial and commercial applications WML supports across the UAE.</p></div>${arrow('Visit Our Clients', 'clients.html')}</div>${clientLogoGrid(true)}</div></section>
    <section class="section home-shop" aria-labelledby="home-shop-title"><div class="wrap"><div class="shop-intro"><div><p class="eyebrow">Instrumentation shop</p><h2 id="home-shop-title">Instruments for your next requirement</h2><p>Explore measuring instruments, test equipment and laboratory calibrators. Ask our team for specifications, availability and a quotation.</p></div>${button('Browse the shop', 'shop-instrumentation-division.html')}</div><div class="product-grid shop-preview">${[
      ['Temperature instruments', '95504a_663c6738fcb14524b1f75e219d9abccf', 'temperature-measuring-instruments'],
      ['Pressure instruments', '95504a_0139387944bf4a72a20c4578878286f7', 'pressure-measuring-instruments'],
      ['Weighing scales', '95504a_b363ace4a54b4346b1f1984d43bde974', 'weights-and-weighing-scales'],
      ['Lab master calibrators', '95504a_a8ce0ad7cd3a4928a6531e1cf017f602', 'lab-master-calibrators']
    ].map(([title, id, anchor]) => `<a class="product-card" href="shop-instrumentation-division.html#${anchor}"><span class="product-image"><span class="product-cutout">${img(asset(id).split('/').pop(), title, 'loading="lazy"')}</span></span><strong>${esc(title)}</strong><span class="product-action">Browse category</span></a>`).join('')}</div></div></section>
    ${enquiry('', true)}`;
  }

  function servicePage(service) {
    const categoryHeading = service.groups.find(group => !group.items.length)?.heading || 'Scope of work';
    const categories = service.groups.filter(group => group.items.length);
    const related = services.filter(item => item.slug !== service.slug);
    const supportingLinks = {
      'calibration-services': [
        ['Browse calibration laboratories', 'calibration.html'],
        ['Calibration and maintenance', 'calibration-and-maintenance.html'],
        ['On-site calibration', 'on-site-calibration.html']
      ],
      'instrumentation-industrial-supply': [
        ['Browse instrument product groups', 'shop-instrumentation-division.html'],
        ['Industrial measuring instruments', 'instrumentation-products.html'],
        ['Master calibration equipment', 'master-calibrators.html']
      ]
    };
    return section(`<div class="service-detail">
      <div class="service-introduction">
        <div class="service-introduction-copy">
          <h2>${esc(service.tagline)}</h2>
          ${service.paragraphs.map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}
          <div class="actions">${button('Request a Quote', quote(service.slug))}${arrow('Contact our team', 'contact.html')}</div>
          ${supportingLinks[service.slug] ? `<nav class="service-supporting-links" aria-label="Related resources">${links(supportingLinks[service.slug])}</nav>` : ''}
        </div>
        <nav class="detail-contents" aria-label="On this page"><h2>On this page</h2>${links([[categoryHeading,"#service-scope"],[service.processHeading,"#service-process"],["Related services","#related-services"]])}<p>${link("View all services","services.html")}</p></nav>
      </div>
      <section class="service-categories" aria-labelledby="service-scope">
        <h2 id="service-scope">${esc(categoryHeading)}</h2>
        <div class="service-category-grid">${categories.map(group => `<article class="service-category"><h3>${esc(group.heading)}</h3>${list(group.items)}</article>`).join('')}</div>
      </section>
      <section class="service-process" aria-labelledby="service-process">
        <h2 id="service-process">${esc(service.processHeading)}</h2>
        <ol class="service-process-grid">${service.process.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
      </section>
      <p class="service-scope-note">${esc(service.note)}</p>
      <section class="service-related" aria-labelledby="related-services">
        <h2 id="related-services">Related services</h2>
        <div class="service-related-grid">${related.map(item => `<a class="service-related-link" href="${item.slug}.html"><span>${esc(item.title)}</span><span aria-hidden="true">→</span></a>`).join('')}</div>
      </section>
    </div>`);
  }

  const contactFaq = [
    ['Is Servtech WML an accredited calibration laboratory?', esc(accreditation)],
    ['Do you offer laboratory calibration?', 'Yes. The team reviews the instrument, parameter and applicable scope before quotation.'],
    ['Do you supply and rent industrial instruments?', 'Yes. Supply is based on customer specifications and availability. Selected instruments and test equipment are available for rental on agreed terms.'],
    ['Do you provide technical manpower?', 'Yes. We coordinate personnel for projects, maintenance, shutdowns and site work, subject to availability and approval.'],
    ['How do I request a calibration quotation?', `Use ${link('Request a Quote', quote('calibration-services'))} to prepare an email for the technical team.`],
    ['What information should I provide about my instruments?', `Provide the make, model, serial number if available, quantity, operating range, required calibration points and expected completion date. Read our ${link('measuring instrument calibration guide', 'measuring-instruments-guide.html')} for more information.`],
    ['How can I check whether a calibration is within WML’s accredited scope?', `Read the ${link('accreditation and scope summary', 'accreditations.html')} and check the exact method, range and location against WML’s EIAC directory entry.`],
    ['How can I request on-site calibration?', `Include the site location, instrument list, access conditions and preferred dates in an ${link('on-site calibration enquiry', 'on-site-calibration.html')}.`],
    ['Where can I get the company profile or accreditation documents?', `Check the ${link('EIAC directory entry', eiacUrl)} for accreditation information. Email ${link('info@wml.ae', 'mailto:info@wml.ae')} for the current company profile, certificate or scope documents.`]
  ];

  function aboutPage() {
    return section(`<div class="about-redesign">
      <div class="about-story"><div><p class="eyebrow">About Servtech WML</p><h2>Our history since 1991</h2><p class="about-lead">${profile}</p>${arrow("Explore our services","services.html")}</div><figure class="about-photo">${picture("aboutLab", 'loading="lazy"')}<figcaption>AI-generated calibration illustration</figcaption></figure></div>
      <div class="about-purpose"><section><h2>Mission</h2><p>To provide reliable technical services and engineering support through professional expertise, quality-focused practices and customer-oriented solutions.</p></section><section><h2>Vision</h2><p>To be a trusted technical solutions partner in the UAE and the wider region, recognized for service quality, technical capability and long-term customer relationships.</p></section></div>
      <section class="about-values"><h2>Core values</h2>${list(["Quality and accuracy","Integrity and transparency","Customer satisfaction","Technical excellence","Safety and responsibility","Continuous improvement"])}</section>
      <section class="about-capabilities"><div><h2>Technical capabilities</h2><p>Our work covers laboratory and on-site calibration, instrument installation and repair, equipment supply, rental and maintenance support.</p>${arrow("Explore our services","services.html")}</div><div><h2>Quality and traceability</h2><p>${accreditation} Share your reporting and traceability requirements when requesting a quote.</p>${arrow("Review accreditation and scope","accreditations.html")}</div></section>
      <section class="about-team"><div><h2>Our team</h2><p>Contact the Dubai technical team for help selecting services, preparing an instrument list or planning an on-site visit.</p></div><div><h2>Why choose Servtech WML?</h2><p>Coordinate laboratory services, field instrumentation and maintenance requirements with a technical team based in Dubai.</p>${arrow("Contact our team","contact.html")}</div></section>
    </div>`);
  }

  const infoPages = {
    'about-us': {
      title: 'About Us', description: 'Meet Servtech WML, a Dubai calibration and industrial instrumentation company supporting industrial and commercial customers across the UAE.',
      content: aboutPage
    },
    services: {
      title: 'Services', description: 'Explore Servtech WML’s three services: instrumentation and calibration, industrial instruments supply and rental, and technical manpower.',
      content: () => section(`<h2>Our three services</h2>${serviceCards()}${additionalServiceContent()}`, 'tinted')
    },
    industries: {
      title: 'Industries We Serve', description: 'Explore calibration, instrumentation, testing and engineering applications for industrial and commercial facilities across the UAE.',
      content: () => section(`<h2>Industry applications</h2>${industryCards(industries)}<p class="more-industries">${arrow('Medical & pharmaceutical sector overview', 'medical-and-pharmaceutical.html')} · ${arrow('Food & beverage sector overview', 'food-and-beverage.html')}</p>`, 'tinted')
    },
    clients: {
      title: 'Our Clients', description: 'Learn about the sectors Servtech WML supports and contact the Dubai technical team about calibration and engineering requirements.',
      content: () => section(`<h2>Selected clients</h2>${clientLogoGrid()}<div class="split clients-details"><article class="prose"><h2>Industrial and commercial customers</h2><p>Servtech WML supports teams responsible for measurement, instrumentation and equipment maintenance. Explore industry applications for oil and gas, utilities, manufacturing, food and beverage and commercial facilities.</p>${arrow('Explore industries and applications', 'industries.html')}<h2>Discuss your requirements</h2><p>Share your industry, equipment list and expected deliverables so the team can discuss relevant experience and service options.</p>${arrow('Contact our technical team', 'contact.html')}</article><figure class="feature-photo">${picture('metals', 'loading="lazy"')}</figure></div>`)
    },
    accreditations: {
      title: 'Accreditations & Certifications', description: 'Check WML’s EIAC calibration laboratory accreditation, active scope entries and guidance on requesting accredited calibration documentation.',
      content: () => section(`<div class="detail-grid"><article class="prose"><h2>ISO/IEC 17025:2017 calibration accreditation</h2><p>${accreditation}</p><h2>Activities in the EIAC directory</h2><ul><li>Top-loading weighing scales</li><li>Temperature sensors with digital or dial indicators</li><li>Analogue and digital pneumatic gauge pressure instruments</li></ul><p>Use the directory to check the exact item, method, range, uncertainty and calibration location. Ask WML to confirm the scope for your specific equipment.</p><h2>Quality assurance and traceability</h2><p>Our quality approach covers applicable technical standards and procedures, traceability and measurement reliability, competent personnel, documentation, customer requirements and continuous improvement.</p><p>Provide the required measurement points, acceptance criteria and traceability requirements. Confirm the available calibration certificate and reporting details with the laboratory before work begins.</p></article><aside class="info-panel"><h2>EIAC directory record</h2><dl class="milestones"><dt>Accreditation number</dt><dd>LB-CAL-102</dd><dt>Initial accreditation</dt><dd>25 September 2024</dd></dl>${button('Open EIAC scope listing', eiacUrl)}<p>${link('Request accreditation documents', 'mailto:info@wml.ae?subject=WML%20accreditation%20documents')}</p></aside></div>`)
    },
    'about-5-1': {
      title: 'Projects & Gallery', description: 'Browse WML’s calibration and instrumentation equipment gallery, including pressure, electrical, flow and dimensional measurement instruments.',
      content: () => section(`<div class="section-head"><div><h2>Equipment gallery</h2><p>Explore instruments used in calibration, testing and industrial measurement.</p></div></div><div class="gallery-filters" role="group" aria-label="Filter equipment gallery" hidden>${['All', ...new Set(galleries.map(item => item[0]))].map((category, i) => `<button type="button" data-filter="${esc(category)}" aria-pressed="${i === 0}">${esc(category)}</button>`).join('')}</div><p class="visually-hidden" id="gallery-status" role="status"></p><div class="card-grid gallery-grid">${galleries.map(([category, image, caption]) => `<figure class="card" data-category="${esc(category)}"><div class="card-photo">${picture(image, 'loading="lazy"')}</div><figcaption><span>${esc(category)}</span><strong>${esc(caption)}</strong></figcaption></figure>`).join('')}</div>`)
    },
    resources: {
      title: 'Resources & Downloads', description: 'Find WML accreditation information, request the company profile or product literature, and read the measuring instrument calibration guide.',
      content: () => section(`<div class="card-grid resource-grid"><article class="info-panel"><h2>Company Profile</h2><p>Request a copy from Servtech WML.</p>${arrow('Request the company profile', 'mailto:info@wml.ae?subject=Company%20profile%20request')}</article><article class="info-panel"><h2>Accreditation Documents</h2><p>See the official directory and WML’s scope summary.</p>${arrow('View accreditation and scope', 'accreditations.html')}</article><article class="info-panel"><h2>Technical Brochures</h2><p>Ask for product literature for your instrument or application.</p>${arrow('Request technical literature', 'mailto:info@wml.ae?subject=Technical%20literature%20request')}</article></div><article class="prose resources-prose"><h2>Technical articles</h2><p>${link('Measuring instrument calibration guide', 'measuring-instruments-guide.html')}</p><p>Understand how calibration, verification and adjustment differ.</p></article>`)
    },
    careers: {
      title: 'Careers', description: 'Explore potential careers in calibration, instrumentation, technical sales and project support with Servtech WML in Dubai.',
      content: () => section(`<article class="prose"><h2>Build your career with Servtech</h2><p>We welcome applications from qualified professionals interested in instrumentation, calibration, engineering, technical sales, industrial supply and project support.</p><h2>Areas of work</h2>${list(['Calibration and instrumentation technicians', 'Electrical and mechanical technicians', 'Technical sales engineers', 'Estimation and tendering', 'Project and operations support'])}<p>Send your CV and relevant qualifications to our company inbox.</p>${button('Email your application', 'mailto:info@wml.ae?subject=Careers%20enquiry')}</article>`)
    },
    'about-4': {
      title: 'Contact Us', description: 'Contact Servtech WML in Al Qusais Industrial Area, Dubai, for laboratory and on-site calibration, instrumentation and engineering enquiries.',
      content: () => section(`<div class="quote-layout">
  <div class="contact-location">
    <h2>Dubai office and laboratory</h2>${contact()}
    <p>${link('www.wml.ae', 'https://www.wml.ae/')}</p>
    <iframe class="contact-map" title="Google Maps of the WML office address in Al Qusais, Dubai" src="${esc(mapEmbedUrl)}" width="600" height="300" loading="lazy" referrerpolicy="no-referrer" allowfullscreen></iframe>
    ${arrow('Directions in Google Maps', mapUrl)}
  </div>
  <div class="form-panel">
    <h2>Send an enquiry</h2><p>Tell us about the calibration, equipment supply, rental or technical manpower support you need.</p>
    <form class="quote-form" id="contact-form" data-email-draft aria-describedby="draft-help" hidden>
      <label>Full name<input name="name" autocomplete="name" maxlength="120" required></label>
      <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
      <label>Company name (optional)<input name="company" autocomplete="organization" maxlength="150"></label>
      <label>Contact number (optional)<input type="tel" name="phone" autocomplete="tel" maxlength="40"></label>
      <label class="wide">Business division<select name="division"><option value="">Select a division (optional)</option>${divisions.map(([title]) => `<option>${esc(title)}</option>`).join('')}<option>Other technical requirements</option></select></label>
      <label class="wide">Subject<input name="subject" maxlength="180" required></label>
      <label class="wide">Service, product or equipment details (optional)<input name="equipment" maxlength="300"></label>
      <label>Quantity (optional)<input type="number" name="quantity" min="1"></label>
      <label>Location (optional)<input name="location" maxlength="160"></label>
      <label>Required date (optional)<input type="date" name="required-date"></label>
      <label class="wide">Message<textarea name="message" rows="5" maxlength="3000" required></textarea></label>
      <div class="wide"><p id="draft-help">Send the draft from your email app and attach your RFQ or supporting documents there.</p><button class="button" type="submit">Open Email Draft</button><p class="draft-status" role="status"></p></div>
    </form>
    <noscript><p>${link('Email info@wml.ae', 'mailto:info@wml.ae?subject=WML%20enquiry')} to contact our team.</p></noscript>
  </div>
</div>`) + section(`<div class="prose"><h2 id="frequently-asked-questions">Frequently asked questions</h2>${faq(contactFaq)}</div>`, 'tinted')
    },
    'request-for-quotation': {
      title: 'Request a Quote', description: 'Prepare an email quotation request for Servtech WML calibration, instrumentation, testing, maintenance or engineering services in the UAE.',
      content: () => section(`<div class="quote-layout"><aside class="info-panel"><h2>Contact the technical team</h2><p>Include equipment quantities, ranges, the site location and any required documentation.</p>${contact()}</aside><div class="form-panel"><h2>Tell us your requirements</h2><p>Send your RFQ, instrument list, technical specifications or manpower requirement for technical and commercial review. Complete the required fields below.</p>
  <form class="quote-form" id="quote-form" data-email-draft aria-describedby="draft-help" hidden>
    <label>Full name<input name="name" autocomplete="name" maxlength="120" required></label>
    <label>Company name<input name="company" autocomplete="organization" maxlength="150" required></label>
    <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required></label>
    <label>Contact number<input type="tel" name="phone" autocomplete="tel" maxlength="40" inputmode="tel" required></label>
    <label class="wide">Service required<select name="service" required><option value="">Select a service</option>${services.map(service => `<option value="${service.slug}">${esc(service.title)}</option>`).join('')}</select></label>
    <label class="wide">Subject<input name="subject" maxlength="180" required></label>
    <label class="wide">Message<textarea name="message" rows="6" maxlength="3000" required></textarea></label>
    <div class="wide"><p id="draft-help">Send the draft from your email app and attach any technical documents there.</p><button class="button" type="submit">Open Email Draft</button><p id="quote-status" class="draft-status" role="status"></p></div>
  </form><noscript><p>${link('Open Email Draft', 'mailto:info@wml.ae?subject=WML%20quotation%20request')} or email info@wml.ae with your name, company, contact number, selected service and requirements. Send the draft from your email app and attach any technical documents there.</p></noscript></div></div>`)
    },
    'privacy-policy': {
      title: 'Privacy Policy', noindex: true, description: 'Review the data flow for WML website enquiries and find the contact address for questions about personal information.',
      content: () => section(`<article class="prose"><h2>Website enquiries</h2><p>The contact and quote forms prepare an email on your device. Your enquiry and any attachments reach WML when you send the message from your email application.</p><h2>External services</h2><p>The contact page loads an interactive map from Google Maps. Google Maps, social media and the accreditation directory have their own privacy practices.</p><h2>Privacy questions</h2><p>Contact ${link('info@wml.ae', 'mailto:info@wml.ae')} for questions about personal information shared in an enquiry.</p></article>`)
    },
    terms: {
      title: 'Terms & Conditions', noindex: true, description: 'Find information about requesting services and confirming project scope, documentation and commercial terms with Servtech WML.',
      content: () => section(`<article class="prose"><h2>Service information</h2><p>The website describes available services and enquiry topics. Contact WML to confirm the equipment, scope, accreditation, availability and documentation for your job.</p><h2>Quotations and work orders</h2><p>Agree scope, pricing, schedule and deliverables with WML before arranging work. Direct commercial or technical questions to ${link('info@wml.ae', 'mailto:info@wml.ae')}.</p></article>`)
    }
  };

  for (const industry of industries) {
    const [title, description, , , slug] = industry;
    infoPages[slug] = {title, description:description + ' Contact WML in Dubai.', content: () => industryPage(industry)};
  }

  const catalogues = ['shop-instrumentation-division', 'items', 'items-20'];
  const legacyRelated = {
    calibration: [['Calibration & Certification Services', 'calibration-services.html'], ['On-site calibration', 'on-site-calibration.html'], ['Calibration and maintenance', 'calibration-and-maintenance.html']],
    'about-8': [['Calibration & Certification Services', 'calibration-services.html'], ['Accreditations & Certifications', 'accreditations.html'], ['Frequently asked questions', 'contact.html#frequently-asked-questions']],
    'shop-instrumentation-division': [['Instrumentation & Industrial Supply', 'instrumentation-industrial-supply.html'], ['Instrumentation Products', 'instrumentation-products.html'], ['Master Calibrators', 'master-calibrators.html']]
  };
  function legacyContent(page) {
    const imageId = serviceImages[page.slug];
    const related = legacyRelated[page.slug];
    if (catalogues.includes(page.slug) || page.slug === 'calibration') {
      return section(contentHtml(page) + (related ? `<div class="resources-prose"><h2>Related pages</h2>${links(related)}</div>` : ''));
    }
    return section(`<div class="${imageId ? 'detail-grid' : ''}"><article class="legacy-copy">${contentHtml(page)}${related ? `<div class="prose"><h2>Related pages</h2>${links(related)}</div>` : ''}</article>${imageId ? `<aside class="gallery detail-aside">${img(asset(imageId).split('/').pop(), page.title + ' equipment', 'loading="lazy"')}</aside>` : ''}</div>`);
  }

  function internalBanner(page, title, intro, service) {
    const photoKey = pageImageKey(page);
    return `<div class="page-hero internal-banner"><div class="wrap">
      <div class="internal-banner-copy"><h1>${esc(title)}</h1><p class="internal-banner-description">${esc(intro)}</p><div class="banner-rule"></div></div>
      ${breadcrumbs({ ...page, title })}
    </div></div>`;
  }

  function editorialContent(html) {
    return html.replace(/<(article|div) class="prose">([\s\S]*?)<\/\1>/g, (match, tag, body) => {
      if (!body.startsWith("<h2>") || body.includes('class="faq"')) return match;
      const parts = body.split(/(?=<h2>)/).filter(Boolean);
      if (parts.length < 2) return match;
      return `<article class="prose editorial-grid">${parts.map(part => `<section>${part}</section>`).join("")}</article>`;
    });
  }

  function render(page) {
    const serviceIndex = services.findIndex(service => service.slug === page.slug);
    const service = services[serviceIndex];
    const info = infoPages[page.slug];
    const title = info?.title || page.title;
    const description = info?.description || service?.summary || page.description;
    const isHome = page.slug === 'index';
    const intro = service?.intro || description;
    const banner = internalBanner(page, title, intro, service);
    const content = isHome ? home() : banner + (service ? servicePage(service, serviceIndex) : info ? editorialContent(info.content()) : editorialContent(legacyContent(page))) + (page.slug === 'request-for-quotation' || info?.noindex ? '' : enquiry(service?.slug));
    return `<!doctype html>
<html lang="en-AE">
<head>${seoHead({ ...page, title, noindex: info?.noindex }, description)}</head>
<body class="${isHome ? 'home-page' : 'internal-page'}">
${header(page)}
<main id="main" tabindex="-1">
${content}
</main>
${footer()}
</body>
</html>
`;
  }
  return { render, infoPages };
}

module.exports = { createCorporatePages, legalName, images, services, industryNames, retiredServices, pageImageKey };

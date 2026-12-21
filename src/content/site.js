// Static homepage copy. Will move to the CMS (plan 6.1) once the backend exists.
export const company = {
  name: 'Rubicon Food Products',
  shortName: 'Rubicon',
  tagline: 'Juice co-packing',
  address: ['1-180 Brodie Drive', 'Richmond Hill, ON L4B 3K8', 'Canada'],
  phone: '(905) 883-1112',
  phoneHref: 'tel:+19058831112',
  // TODO: set the public contact email; the email line is hidden while empty.
  email: '',
}

export const nav = [
  { label: 'Services', href: '#services' },
  { label: 'Quality', href: '#quality' },
  { label: 'How we work', href: '#process' },
  { label: 'Customer portal', href: '#portal' },
  { label: 'Contact', href: '#contact' },
]

export const hero = {
  eyebrow: 'Co-packing in Richmond Hill, Ontario',
  // U+2011 non-breaking hyphen keeps "co-packing" on one line
  title: 'Your partner for premium juice co\u2011packing',
  subtitle:
    'From recipe to finished pallets, Rubicon Food Products produces juices, nectars and cocktails for brands across North America, with full lot traceability and an online portal for every customer.',
}

export const highlights = [
  { value: '1L & 200ml', label: 'Tetra carton formats' },
  { value: 'FDA', label: 'Registered facility' },
  { value: 'Lot-level', label: 'Traceability' },
  { value: '24/7', label: 'Online customer portal' },
]

export const services = [
  {
    icon: 'factory',
    title: 'Contract manufacturing',
    text: 'Batch production of your recipe on our filling lines, packed in cases and pallets ready to ship.',
  },
  {
    icon: 'flask',
    title: 'Recipe development',
    text: 'Formulation, Brix and acidity targets, and cost estimates per case before the first trial run.',
  },
  {
    icon: 'box',
    title: 'Packaging',
    text: '1L and 200ml cartons with caps and straws, plus trays, pallets and wrap.',
  },
  {
    icon: 'drum',
    title: 'Raw material management',
    text: 'We receive and store your concentrates, flavours and packaging and report balances to you.',
  },
  {
    icon: 'truck',
    title: 'Shipping & logistics',
    text: 'Pickup scheduling with your carriers, bills of lading, and FIFO lot selection on every shipment.',
  },
  {
    icon: 'screen',
    title: 'Online visibility',
    text: 'See orders, inventory, production, BOLs and invoices online at any time.',
  },
]

export const productTypes = ['100% Juice', 'Nectar', 'Cocktail', 'Organic', 'Tomato & vegetable']

export const quality = [
  {
    title: 'FDA registered',
    text: 'Registered food canning establishment, with process filings for each product.',
  },
  {
    title: 'Batch QC',
    text: 'Every batch is checked against its specification: Brix, acidity, pH and vitamin C.',
  },
  {
    title: 'Full traceability',
    text: 'Each shipment records lot numbers, from raw material receipt to the pallet that leaves our dock.',
  },
]

export const process = [
  { title: 'Inquiry', text: 'Tell us about your product, volumes and target markets.' },
  { title: 'Formulation', text: 'We build the recipe, specification and cost per case.' },
  { title: 'Trial run', text: 'A pilot batch to confirm taste, quality and packaging.' },
  { title: 'Production', text: 'Scheduled production with lot codes and QC on every batch.' },
  { title: 'Shipping', text: 'Pallets shipped FIFO to your customers with full documentation.' },
]

export const portalFeatures = [
  'Place purchase orders online',
  'Track finished goods and raw material balances',
  'Follow production by lot',
  'Download bills of lading',
  'View and download invoices',
]

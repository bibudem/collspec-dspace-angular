import React from 'react';

/*
 * NIMA 2026-12-08
 *
 * Affiche les logos Creative Commons dans le panneau Droits (AttributionPanel).
 * Ne modifie ni le manifeste IIIF ni ManifestService.java.
 * SVG : src/themes/collspec/assets/images/rights/
 *
 * Mirador 3.4.3 rend chaque valeur de "rights" ainsi :
 *   <Link href={v} key={v.toString()}>{v}</Link>
 * On remplace donc chaque URI CC connue par un objet qui :
 *   - se convertit en URL du deed (href, key) : deed.fr en français, URI canonique en anglais
 *   - est itérable et rend un logo + un libellé (enfants du lien)
 */

const BASE = '/assets/collspec/images/rights/';

const lang = new URLSearchParams(window.location.search).get('lang');
const IS_EN = lang === 'en';

const BADGES = {
  'creativecommons.org/publicdomain/mark/1.0': {
    img: 'pdm.svg',
    fr: 'Marque du Domaine Public 1.0 universel',
    en: 'Public Domain Mark 1.0 Universal',
  },
  'creativecommons.org/publicdomain/zero/1.0': {
    img: 'cc0.svg',
    fr: 'CC0 1.0 Universel',
    en: 'CC0 1.0 Universal',
  },
  'creativecommons.org/licenses/by/4.0': {
    img: 'by.svg',
    fr: 'Attribution 4.0 International',
    en: 'Attribution 4.0 International',
  },
  'creativecommons.org/licenses/by-sa/4.0': {
    img: 'by-sa.svg',
    fr: 'Attribution - Partage dans les mêmes conditions 4.0 International',
    en: 'Attribution-ShareAlike 4.0 International',
  },
  'creativecommons.org/licenses/by-nd/4.0': {
    img: 'by-nd.svg',
    fr: 'Attribution - Pas de modification 4.0 International',
    en: 'Attribution-NoDerivatives 4.0 International',
  },
  'creativecommons.org/licenses/by-nc/4.0': {
    img: 'by-nc.svg',
    fr: 'Attribution - Utilisation non commerciale 4.0 International',
    en: 'Attribution-NonCommercial 4.0 International',
  },
  'creativecommons.org/licenses/by-nc-sa/4.0': {
    img: 'by-nc-sa.svg',
    fr: 'Attribution - Utilisation non commerciale - Partage dans les mêmes conditions 4.0 International',
    en: 'Attribution-NonCommercial-ShareAlike 4.0 International',
  },
  'creativecommons.org/licenses/by-nc-nd/4.0': {
    img: 'by-nc-nd.svg',
    fr: 'Attribution - Utilisation non commerciale - Pas de modification 4.0 International',
    en: 'Attribution-NonCommercial-NoDerivatives 4.0 International',
  },
};

function normalize(uri) {
  return String(uri || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(www\.)?/, '')
    .replace(/[?#].*$/, '')
    .replace(/\/deed(\.[a-z-]+)?$/, '')
    .replace(/\/+$/, '');
}

function getBadge(uri) {
  return BADGES[normalize(uri)] || null;
}

/* Valeur de remplacement : chaîne pour href/key, itérable pour le contenu du lien */
function makeRightsItem(uri, badge) {
  const label = IS_EN ? badge.en : badge.fr;
  const href = IS_EN ? uri : uri.replace(/\/?$/, '/') + 'deed.fr';

  const content = [
    React.createElement('img', {
      key: 'logo',
      src: BASE + badge.img,
      alt: label,
      style: { height: 31, maxWidth: '100%', verticalAlign: 'middle' },
    }),
    React.createElement(
      'span',
      { key: 'label', style: { display: 'block', marginTop: 4 } },
      label
    ),
  ];

  return {
    toString() {
      return href;
    },
    [Symbol.iterator]() {
      return content[Symbol.iterator]();
    },
  };
}

/* Si quoi que ce soit plante, on réaffiche le panneau d'origine */
class SafeBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.error('RightsDisplayPlugin:', error);
  }

  render() {
    if (this.state.failed) {
      return React.createElement(this.props.TargetComponent, this.props.original);
    }
    return this.props.children;
  }
}

function RightsDisplay(props) {
  const TargetComponent = props.TargetComponent;
  const targetProps = props.targetProps || {};

  if (!TargetComponent) return null;

  const rights = Array.isArray(targetProps.rights) ? targetProps.rights : [];

  if (!rights.some((r) => getBadge(r))) {
    return React.createElement(TargetComponent, targetProps);
  }

  const newRights = rights.map((r) => {
    const badge = getBadge(r);
    return badge ? makeRightsItem(r, badge) : r;
  });

  return React.createElement(
    SafeBoundary,
    { TargetComponent: TargetComponent, original: targetProps },
    React.createElement(TargetComponent, { ...targetProps, rights: newRights })
  );
}

const RightsDisplayPlugin = {
  name: 'RightsDisplayPlugin',
  target: 'AttributionPanel',
  mode: 'wrap',
  component: RightsDisplay,
};

export default [RightsDisplayPlugin];

import React from 'react';

/*
 * NIMA 2026-05-25
 *
 * Plugin Mirador maison pour gérer les libellés dans Collections spéciales.
 *
 * Filtre Mirador uniquement pour l’affichage.
 *
 * Objectif :
 * - Masquer en permanence les champs de contrôle "Community UUID"
 *   et "Collection UUID" dans Mirador.
 * - Appliquer des règles d’affichage selon le UUID de communauté
 *   et/ou le UUID de collection présent dans les métadonnées cachées.
 *
 * Important :
 * - Ce script ne modifie pas le manifeste IIIF.
 * - Il modifie seulement l’affichage dans le panneau ManifestInfo.
 * - Les libellés visibles doivent correspondre exactement aux constantes ci-dessous.
 */

const COMMUNITY_FIELD_LABEL = 'comm_uuid';
const COLLECTION_FIELD_LABEL = 'coll_uuid';

const COMMUNITY_RULES = {
  
  /* Estampes et illustrations anciennes */
  
  '5143566f-005d-4ef0-ae30-e4ea5c7c7296': {
    hideLabels: ['description'],
  },
  
  /* Manuscrits */
  
  'f86ec7f4-1c69-498d-8f69-83f5af2e4d05': {
    hideLabels: ['description'],
  },
  
  /* Sciences humaines et lettres */
  
  '45763db4-8b08-4191-99be-c24ad7f06acf': {
    hideLabels: ['description'],
  },
  
  /* Sciences et médecine */
  
  '38f7268d-96c8-474a-964b-925c7765fbec': {
    hideLabels: ['description'],
  },
  
  /* Incunables */
  
  '4ef1b8f9-1b03-4251-8f16-848437fd007a': {
    hideLabels: ['description', 'Couverture'],
  },
  
  /* Sciences et médecine -- Périodiques */
  
  '87ee4cf9-d330-445d-b586-3efd98d5102d': {
    hideLabels: ['description', 'identifient', 'Couverture', 'Autre(s) Titre(s)'],
  },
  
  /* Estampes et illustrations anciennes */

  '62bde786-d4cf-452d-a4e5-3507f0102644': {
    hideLabels: ['description', 'Sujet(s)', 'Autre(s) Titre(s)', 'Pays d’origine', 'Collection', 'Résumé'],
  },
  
   /* Sciences et médecine -- Fonds Camille Laverdière */
  
  '15be1e91-ec30-4ba0-88a9-2a167301537c': {
    hideLabels: ['description', 'Contributeur(s)', 'Collection', 'Source'],
  },
  
};

const COLLECTION_RULES = {
  
  /* Théologie et philosophie -- Collection monographies */
  
  'ee737cff-446f-42e0-a4e3-bc86cb50606a': {
    hideLabels: ['description'],
  },
  
  /* Droit -- Collection générale */
  
  '2585cddd-7a80-4a3e-8140-741691aeadf9': {
    hideLabels: ['description'],
  },
  
  /* Éducation -- Collection monographies */
  
  '3dae11e2-ec28-4b64-a447-7ab421b1f274': {
    hideLabels: ['description', 'Couverture'],
  },
  
  /* Sciences politiques, économiques et sociales -- Collection monographies */
  
  '9b47874b-a388-4615-9766-b2acf52cca1d': {
    hideLabels: ['description'],
  },
  
  /* Iconographie -- Affiches de guerre */
  
  '535a320b-cd79-4ed5-a4e0-e1fb9e501bf6': {
    hideLabels: ['description', 'Sujet(s)', 'Autre(s) Titre(s)'],
  },
  
  /* Sciences et médecine -- Numéros de revue */
  
  '08d97b80-89d7-4858-b80d-5bda0ea2af9b': {
    hideLabels: ['description', 'identifient', 'Couverture', 'Autre(s) Titre(s)'],
  },
  
  /* Théologie et philosophie -- Numéros de revue */
  
  '70790cf8-532b-4b9b-84fc-6703a0ddcd49': {
    hideLabels: ['description', 'identifient', 'Couverture', 'Autre(s) Titre(s)'],
  },
  
  /* Science sociales -- Numéros de revue */
  
  'a1af2501-364a-4169-ae61-7f16ad0c9acc': {
    hideLabels: ['description', 'identifient', 'Couverture', 'Autre(s) Titre(s)'],
  },
  
  /* Sciences humaines et lettres -- Numéros de revue */
  
  '882c8674-8c32-4063-8784-92f7e359168b': {
    hideLabels: ['description', 'identifient', 'Couverture', 'Autre(s) Titre(s)'],
  },
  
  /* Iconographie -- Estampes et illustrations anciennes -- Collection Bartin */
  
  'd17cb258-74a2-47a5-be4f-e99a951f69fe': {
    hideLabels: ['description', 'Sujet(s)', 'Autre(s) Titre(s)', 'Pays d’origine', 'Collection'],
  },
  
  /* Iconographie -- Estampes et illustrations anciennes -- Les gestes admirables */
  
  'b0d4e717-4d28-466f-bab5-4b700a2c8bf6': {
    hideLabels: ['description', 'Sujet(s)', 'Autre(s) Titre(s)', 'Pays d’origine', 'Collection'],
  },
  
  /* Canadiana et Americana -- Collection de monographies */
  
  '820b932f-0c4a-44c5-a55b-f5c241e9dc13': {
    hideLabels: ['description'],
  },
  
  /* Canadiana et Americana -- Marques de provenance */
  
  '92541637-a41d-4b3a-a631-d198a44111d3': {
    hideLabels: ['description', 'Auteur(s)', 'Sujet(s)', 'Autre(s) Titre(s)', 'Pays d’origine', 'Source', 'Identifiant'],
  },
  
  /* Canadiana et Americana -- Melzack */
  
  '8f954656-7a19-4d4e-b82b-605310056b61': {
    hideLabels: ['description', 'Pays d’origine', 'Contributeur(s)', 'Fonds', 'Identifiant'],
  },
  
  /* Canadiana et Americana -- Archives Baby */
  
  'e7e05d12-f8bd-40be-b8ce-48ab3359de66': {
    hideLabels: ['description', 'Pays d’origine', 'Contributeur(s)', 'Fonds', 'Identifiant'],
  },
  
  /* Sciences et médecine -- Collection Éloi-Philippe-Chagnon */
  
  'e2c433f0-fba1-4a3f-a6a3-a8dd2c0347d0': {
    hideLabels: ['description'],
  },
  
  /* Éducation -- Collection Jeanne et Maurice Villeneuve */
  
  '98500db1-b05c-4013-b443-c8a260850640': {
    hideLabels: ['description'],
  },
  
  /* Images d'aménagement (/diame) */
  
  '463625e1-602d-4844-a94f-5df83c681054': {
    hideLabels: ['description', 'Contributeur(s)', 'Collection', 'Source'],
  },
  
  /* Archives patrimoniales et mur de visualisation – Illustrations inuit */
  
  '699d9a2c-27dd-4bc3-b74f-30d0a171c2ec': {
    hideLabels: ['description', 'Pays d’origine'],
  },
  
};

function labelToText(label) {
  if (!label) return '';

  if (typeof label === 'string') return label;

  if (Array.isArray(label)) return label.join(' ');

  if (typeof label === 'object') {
    return Object.values(label).flat().join(' ');
  }

  return String(label);
}

function valuesToText(values) {
  if (!values) return '';

  if (Array.isArray(values)) return values.join(' ');

  if (typeof values === 'object') {
    return Object.values(values).flat().join(' ');
  }

  return String(values);
}

function getControlValue(manifestMetadata, fieldLabel) {
  const controlEntry = manifestMetadata.find((entry) => {
    const label = labelToText(entry.label).trim();
    return label === fieldLabel;
  });

  if (!controlEntry) return null;

  return valuesToText(controlEntry.values).trim();
}

function getLabelsToHide(communityUuid, collectionUuid) {
  const labels = new Set();

  if (communityUuid && COMMUNITY_RULES[communityUuid]) {
    COMMUNITY_RULES[communityUuid].hideLabels.forEach((label) => labels.add(label));
  }

  if (collectionUuid && COLLECTION_RULES[collectionUuid]) {
    COLLECTION_RULES[collectionUuid].hideLabels.forEach((label) => labels.add(label));
  }

  return labels;
}

function shouldHide(entry, labelsToHide) {
  const label = labelToText(entry.label).trim();

  if (label === COMMUNITY_FIELD_LABEL) return true;
  if (label === COLLECTION_FIELD_LABEL) return true;

  return labelsToHide.has(label);
}

function HideManifestInfo(props) {
  const TargetComponent = props.TargetComponent;
  const targetProps = props.targetProps || {};
  const manifestMetadata = Array.isArray(props.manifestMetadata)
    ? props.manifestMetadata
    : [];

  if (!TargetComponent) return null;

  const communityUuid = getControlValue(manifestMetadata, COMMUNITY_FIELD_LABEL);
  const collectionUuid = getControlValue(manifestMetadata, COLLECTION_FIELD_LABEL);

  const labelsToHide = getLabelsToHide(communityUuid, collectionUuid);

  const filteredMetadata = manifestMetadata.filter(
    (entry) => !shouldHide(entry, labelsToHide)
  );

  return React.createElement(TargetComponent, {
    ...targetProps,
    manifestMetadata: filteredMetadata,
  });
}

const HideMetadataPlugin = {
  name: 'HideMetadataPlugin',
  target: 'ManifestInfo',
  mode: 'wrap',
  component: HideManifestInfo,
};

export default [HideMetadataPlugin];
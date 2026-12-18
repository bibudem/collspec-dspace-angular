import {
  combineLatest,
  Observable,
} from 'rxjs';
import {
  map,
  take,
} from 'rxjs/operators';

import { RouteService } from '../../../../../../app/core/services/route.service';

/**
 * Pages de résultats vers lesquelles le bouton « Retour aux résultats » peut ramener.
 * DSpace 9.4 y ajoute l'accueil (/home) ; collspec le retire : l'accueil n'est pas une liste de résultats
 * et le logo y ramène déjà.
 */
export const COLLSPEC_RESULTS_ROUTE = /^(\/search|\/browse|\/collections|\/admin\/search|\/mydspace)/;

/**
 * Affiche le bouton seulement quand on arrive d'une page de résultats.
 * - Sans page précédente (lien direct ou F5) : DSpace reprend la page de résultats retenue pour la session.
 * - Venant d'une autre page (accueil, page d'information…) : pas de bouton, pour ne pas ramener
 *   vers d'anciens résultats que l'on a quittés depuis.
 */
export function resultsOnlyBackButton(routeService: RouteService, baseButton$: Observable<boolean>): Observable<boolean> {
  return combineLatest([routeService.getPreviousUrl().pipe(take(1)), baseButton$]).pipe(
    map(([previousUrl, show]) => show && (!previousUrl || COLLSPEC_RESULTS_ROUTE.test(previousUrl))),
  );
}

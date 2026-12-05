import { AsyncPipe, NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';

import { RouterOutlet } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { map } from 'rxjs/operators';

import { CollectionPageComponent as BaseComponent } from '../../../../app/collection-page/collection-page.component';
import { getFirstSucceededRemoteData } from '../../../../app/core/shared/operators';
import {
  fadeIn,
  fadeInOut,
} from '../../../../app/shared/animations/fade';
import { ThemedComcolPageBrowseByComponent } from '../../../../app/shared/comcol/comcol-page-browse-by/themed-comcol-page-browse-by.component';
import { ThemedComcolPageContentComponent } from '../../../../app/shared/comcol/comcol-page-content/themed-comcol-page-content.component';
import { ComcolPageHeaderComponent } from '../../../../app/shared/comcol/comcol-page-header/comcol-page-header.component';
import { ComcolPageLogoComponent } from '../../../../app/shared/comcol/comcol-page-logo/comcol-page-logo.component';
import { DsoEditMenuComponent } from '../../../../app/shared/dso-page/dso-edit-menu/dso-edit-menu.component';
import { ErrorComponent } from '../../../../app/shared/error/error.component';
import { ThemedLoadingComponent } from '../../../../app/shared/loading/themed-loading.component';
import { ObjectCollectionComponent } from '../../../../app/shared/object-collection/object-collection.component';
import { VarDirective } from '../../../../app/shared/utils/var.directive';


@Component({
  selector: 'ds-themed-collection-page',
  templateUrl: './collection-page.component.html',
  styleUrls: ['./collection-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    fadeIn,
    fadeInOut,
  ],
  standalone: true,
  imports: [
    ThemedComcolPageContentComponent,
    ErrorComponent,
    ThemedLoadingComponent,
    TranslateModule,
    VarDirective,
    AsyncPipe,
    NgClass,
    ComcolPageHeaderComponent,
    ComcolPageLogoComponent,
    DsoEditMenuComponent,
    ThemedComcolPageBrowseByComponent,
    ObjectCollectionComponent,
    RouterOutlet,
  ],
})
/**
 * This component represents a detail page for a single collection
 */
export class CollectionPageComponent extends BaseComponent implements OnInit {
  handleCopied = false;
  private copyTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly title = inject(Title);

  ngOnInit(): void {
    super.ngOnInit();

    this.collectionRD$
      .pipe(
        getFirstSucceededRemoteData(),
        map((remoteData) => remoteData.payload),
        takeUntilDestroyed()
      )
      .subscribe((collection) => {
        this.title.setTitle(collection.name);
      });
  }

  copyHandle(url: string): void {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer);
      this.copyTimer = null;
    }
    this.handleCopied = false;
    this.cdr.markForCheck();

    navigator.clipboard.writeText(url).then(() => {
      this.handleCopied = true;
      this.cdr.markForCheck();
      this.copyTimer = setTimeout(() => {
        this.handleCopied = false;
        this.copyTimer = null;
        this.cdr.markForCheck();
      }, 2000);
    }).catch(() => {});
  }
}
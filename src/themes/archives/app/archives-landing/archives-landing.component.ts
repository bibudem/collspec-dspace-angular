import { Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'ds-archives-landing',
  templateUrl: './archives-landing.component.html',
  styleUrls: ['./archives-landing.component.scss'],
  standalone: false,
})
export class ArchivesLandingComponent implements OnInit {

  constructor(
    private title: Title,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.title.setTitle(
      this.translate.instant('info.archives.title')
    );
  }
}
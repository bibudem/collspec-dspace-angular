import { Component, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'ds-diame-landing',
  templateUrl: './diame-landing.component.html',
  styleUrls: ['./diame-landing.component.scss'],
  standalone: false,
})
export class DiameLandingComponent implements OnInit {

  constructor(
    private title: Title,
    private translate: TranslateService
  ) {}

  ngOnInit(): void {
    this.title.setTitle(
      this.translate.instant('info.diame.title')
    );
  }
}
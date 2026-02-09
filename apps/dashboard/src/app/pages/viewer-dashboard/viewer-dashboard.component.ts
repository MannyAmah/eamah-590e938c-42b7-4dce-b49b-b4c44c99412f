import { Component } from '@angular/core';
import { DashboardComponent } from '../dashboard/dashboard.component';

@Component({
  selector: 'app-viewer-dashboard',
  standalone: true,
  imports: [DashboardComponent],
  template: `<app-dashboard />`,
})
export class ViewerDashboardComponent {}

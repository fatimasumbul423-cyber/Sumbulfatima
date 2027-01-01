import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api';
import { Dashboard } from '../core/models';
import { ToastService } from '../core/toast';

@Component({
  selector: 'app-admin-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @if (d(); as d) {
      <section class="hello"><div><h2>Welcome back</h2><p>Everything on your page comes from here. Changes appear on the site straight away.</p></div></section>
      <div class="grid c4">
        <div class="stat"><b>{{ d.projects }}</b><span>Projects</span></div>
        <div class="stat"><b>{{ d.skills }}</b><span>Skills</span></div>
        <div class="stat"><b>{{ d.messages }}</b><span>Form entries</span></div>
        <div class="stat" [class.hot]="d.unread > 0"><b>{{ d.unread }}</b><span>New entries</span></div>
      </div>
      <section class="panel">
        <h2>Latest form entries</h2>
        <p class="sub">The five most recent entries from your website's contact form.</p>
        @if (!d.latestMessages.length) {<p class="empty">No entries yet. They will appear here when someone uses the contact form.</p>}
        @else {
          <div class="table-wrap"><table>
            <thead><tr><th>From</th><th>Message</th><th>Received</th><th></th></tr></thead>
            <tbody>
              @for (m of d.latestMessages; track m.id) {
                <tr>
                  <td><strong>{{ m.name }}</strong><br><span class="sub" style="margin:0">{{ m.email }}</span></td>
                  <td>{{ m.message.length > 90 ? m.message.slice(0, 90) + '…' : m.message }}</td>
                  <td>{{ fmt(m.createdAt) }} @if (!m.isRead) {<span class="pill new">New</span>}</td>
                  <td><a class="btn ghost sm" routerLink="/admin/contact" [queryParams]="{ tab: 'entries' }">Open</a></td>
                </tr>
              }
            </tbody>
          </table></div>
        }
      </section>
      <section class="panel">
        <h2>Shortcuts</h2>
        <div class="row-actions">
          <a class="btn ghost" routerLink="/admin/settings">Texts &amp; links</a>
          <a class="btn ghost" routerLink="/admin/cards">Cards</a>
          <a class="btn ghost" routerLink="/admin/projects">Projects</a>
          <a class="btn ghost" routerLink="/admin/skills">Skills</a>
          <a class="btn ghost" routerLink="/admin/experience">Experience</a>
          <a class="btn ghost" routerLink="/admin/contact">Contact</a>
        </div>
      </section>
    }`,
})
export class AdminDashboard implements OnInit {
  private readonly api = inject(Api);
  private readonly toast = inject(ToastService);
  protected readonly d = signal<Dashboard | null>(null);
  protected fmt = (s: string): string => new Date(s).toLocaleString();

  async ngOnInit(): Promise<void> {
    try { this.d.set(await this.api.get<Dashboard>('/admin/dashboard')); } catch (e) { this.toast.fail(e); }
  }
}

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './shared/ui/toast/toast-container.component';
import { ConfirmModalComponent } from './shared/ui/confirm-modal/confirm-modal.component';
import { AiAssistantLauncherComponent } from './shared/ui/ai-assistant/ai-assistant-launcher.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastContainerComponent, ConfirmModalComponent, AiAssistantLauncherComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'TicketShow';
}

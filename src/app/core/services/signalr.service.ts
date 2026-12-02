import { Injectable, OnDestroy } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SeatStatusUpdate {
  eventId: string;
  seatIds: string[];
  status: 'Available' | 'Locked' | 'Sold';
  remainingSeconds: number;
}

export interface StandingQuotaUpdate {
  eventId: string;
  ticketTierId: string;
  remainingQuota: number;
}

@Injectable({
  providedIn: 'root'
})
export class SignalRService implements OnDestroy {
  private hubConnection: signalR.HubConnection | null = null;
  private currentEventId: string | null = null;

  private readonly seatStatusChangedSubject = new Subject<SeatStatusUpdate>();
  readonly seatStatusChanged$: Observable<SeatStatusUpdate> = this.seatStatusChangedSubject.asObservable();

  private readonly standingQuotaChangedSubject = new Subject<StandingQuotaUpdate>();
  readonly standingQuotaChanged$: Observable<StandingQuotaUpdate> = this.standingQuotaChangedSubject.asObservable();

  private readonly connectionStateSubject = new BehaviorSubject<'Connected' | 'Connecting' | 'Disconnected' | 'Reconnecting'>('Disconnected');
  readonly connectionState$: Observable<'Connected' | 'Connecting' | 'Disconnected' | 'Reconnecting'> = this.connectionStateSubject.asObservable();

  constructor() {
    this.initHubConnection();
  }

  private initHubConnection(): void {
    const hubUrl = `${environment.hubUrl}/seats`;

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(hubUrl, {
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000])
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    this.hubConnection.on('SeatStatusChanged', (payload: any) => {
      this.seatStatusChangedSubject.next({
        eventId: payload.eventId || payload.EventId,
        seatIds: payload.seatIds || payload.SeatIds || [],
        status: payload.status || payload.Status,
        remainingSeconds: payload.remainingSeconds ?? payload.RemainingSeconds ?? 0
      });
    });

    this.hubConnection.on('StandingQuotaChanged', (payload: any) => {
      this.standingQuotaChangedSubject.next({
        eventId: payload.eventId || payload.EventId,
        ticketTierId: payload.ticketTierId || payload.TicketTierId,
        remainingQuota: payload.remainingQuota ?? payload.RemainingQuota ?? 0
      });
    });

    this.hubConnection.onreconnecting(() => {
      this.connectionStateSubject.next('Reconnecting');
    });

    this.hubConnection.onreconnected(() => {
      this.connectionStateSubject.next('Connected');
      if (this.currentEventId) {
        this.joinEvent(this.currentEventId);
      }
    });

    this.hubConnection.onclose(() => {
      this.connectionStateSubject.next('Disconnected');
    });
  }

  async startConnection(): Promise<void> {
    if (!this.hubConnection) {
      this.initHubConnection();
    }

    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      return;
    }

    try {
      this.connectionStateSubject.next('Connecting');
      await this.hubConnection?.start();
      this.connectionStateSubject.next('Connected');
    } catch (err) {
      this.connectionStateSubject.next('Disconnected');
      console.warn('SignalR Hub Connection error, will retry on demand:', err);
    }
  }

  async joinEvent(eventId: string): Promise<void> {
    this.currentEventId = eventId;
    await this.startConnection();

    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      try {
        await this.hubConnection.invoke('JoinEvent', eventId);
      } catch (err) {
        console.error('SignalR failed to invoke JoinEvent:', err);
      }
    }
  }

  async leaveEvent(eventId: string): Promise<void> {
    if (this.hubConnection?.state === signalR.HubConnectionState.Connected) {
      try {
        await this.hubConnection.invoke('LeaveEvent', eventId);
      } catch (err) {
        console.error('SignalR failed to invoke LeaveEvent:', err);
      }
    }
    if (this.currentEventId === eventId) {
      this.currentEventId = null;
    }
  }

  ngOnDestroy(): void {
    if (this.hubConnection) {
      this.hubConnection.stop();
      this.hubConnection = null;
    }
  }
}

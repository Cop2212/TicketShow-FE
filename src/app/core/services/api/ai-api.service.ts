import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { AiChatRequest, AiChatResponse, ApiResponse } from '../../models';

@Injectable({
  providedIn: 'root'
})
export class AiApiService {
  private readonly api = inject(ApiService);

  chat(request: AiChatRequest): Observable<ApiResponse<AiChatResponse>> {
    return this.api.post<AiChatResponse, AiChatRequest>('ai/chat', request);
  }
}

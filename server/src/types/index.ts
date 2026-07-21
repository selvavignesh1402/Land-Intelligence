export interface ChatMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  name?: string;
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface StreamChunk {
  type: 'delta' | 'done' | 'error' | 'tool_call';
  content?: string;
  tool_call?: ToolCall;
  error?: string;
}

export interface PropertyData {
  id: string;
  title: string;
  surveyNo: string;
  address: string;
  lat: number;
  lng: number;
  area: number;
  areaUnit: string;
  price: number;
  pricePerSqft: number;
  propertyType: string;
  zoning: string;
  roadSurface: string;
  facing: string;
  elevation: string;
  waterSource: string;
  electricity: string;
  drainage: string;
  valuationInputs: Record<string, number>;
  nearby: NearbyPlace[];
  owner?: string;
  registrationDate?: string;
  encumbrance?: string;
  documents?: { name: string; type: string; status: string; }[];
  market?: Record<string, unknown>;
  aiModel?: Record<string, unknown>;
  aiAnalysis?: Record<string, unknown>;
}

export interface NearbyPlace {
  name: string;
  category: string;
  distance: string;
  type: string;
}

export interface AgentRequest {
  message: string;
  propertyId: string;
  history?: ChatMessage[];
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}



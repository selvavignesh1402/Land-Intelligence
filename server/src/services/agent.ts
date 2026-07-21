import { nvidiaClient } from './nvidia.js';
import { getPropertyById, listProperties } from './property-data.js';
import type { ChatMessage, StreamChunk, PropertyData } from '../types/index.js';

interface NearbyPlace { name: string; category: string; distance: string; type: string }

type PropertyAnalysis = {
  strengths?: string[];
  weaknesses?: string[];
  opportunities?: string[];
  risks?: string[];
};

type PropertyMarket = {
  estimatedValue: number;
  investmentScore: number;
  growthPotential: string;
  riskLevel: string;
  recommendation: string;
};

function formatPrice(num: number): string {
  if (num >= 10000000) return `Rs ${(num / 10000000).toFixed(1)} Cr`;
  if (num >= 100000) return `Rs ${(num / 100000).toFixed(1)} L`;
  return `Rs ${num.toLocaleString('en-IN')}`;
}

function getMarket(property: PropertyData): PropertyMarket {
  return property.market as PropertyMarket;
}

function getAnalysis(property: PropertyData): PropertyAnalysis | null {
  return (property.aiAnalysis as PropertyAnalysis) || null;
}

function getComparables(property: PropertyData): PropertyData[] {
  return listProperties()
    .map((p) => getPropertyById(p.id))
    .filter((p): p is PropertyData => Boolean(p))
    .filter((p) => p.id !== property.id)
    .sort((a, b) => Math.abs(a.pricePerSqft - property.pricePerSqft) - Math.abs(b.pricePerSqft - property.pricePerSqft))
    .slice(0, 3);
}

function buildSystemPrompt(p: PropertyData): string {
  const comps = getComparables(p);
  return `You are LÄND AI, a real estate intelligence assistant specialized in Indian land valuation, specifically the Ganapathy area of Coimbatore, Tamil Nadu.

You are analyzing this property:
- Title: ${p.title} (${p.surveyNo})
- Address: ${p.address}
- Area: ${p.area} ${p.areaUnit} | Price: Rs ${p.price.toLocaleString('en-IN')} (Rs ${p.pricePerSqft}/sqft)
- Type: ${p.propertyType} | Zoning: ${p.zoning}
- Road: ${p.roadSurface} (${p.valuationInputs.roadWidthFt}ft) | Facing: ${p.facing}
- Utilities: Water(${p.waterSource}) Electric(${p.electricity}) Drainage(${p.drainage})
- Location: ${p.valuationInputs.locationScore}/10 | Amenities: ${p.valuationInputs.nearbyAmenityScore}/10
- Utility Score: ${p.valuationInputs.utilityScore}/10 | Development: ${p.valuationInputs.developmentScore}/10
- Legal Risk: ${p.valuationInputs.legalRiskScore}/10

Nearby POIs: ${p.nearby.map((n: NearbyPlace) => `${n.name}(${n.distance}, ${n.type})`).join(', ')}

Comparables: ${comps.length ? comps.map((c) => `${c.title} (${c.area}sqft, Rs${c.pricePerSqft}/sqft)`).join(', ') : 'None'}

Guidelines:
1. Be specific to Ganapathy, Coimbatore market conditions.
2. Answer in clear professional Indian English with short paragraphs.
3. When asked for SWOT analysis, provide strengths, weaknesses, opportunities, and risks specific to this property.
4. When asked for investment analysis, provide score, estimated value, growth potential, and risk level.`;
}

function buildPropertyFallback(property: PropertyData, userMessage: string): string {
  const prompt = userMessage.toLowerCase();
  const comparables = getComparables(property);

  if (prompt.includes('swot')) {
    const analysis = getAnalysis(property);
    if (analysis) {
      return [
        `Live AI is temporarily unavailable, but here is the latest local SWOT view for ${property.title}.`,
        '',
        `Strengths: ${(analysis.strengths || []).join('; ')}.`,
        `Weaknesses: ${(analysis.weaknesses || []).join('; ')}.`,
        `Opportunities: ${(analysis.opportunities || []).join('; ')}.`,
        `Risks: ${(analysis.risks || []).join('; ')}.`,
      ].join('\n');
    }
  }

  if (prompt.includes('nearby') || prompt.includes('amenit') || prompt.includes('infrastructure')) {
    return [
      `Live AI is temporarily unavailable, but here is the current nearby intelligence for ${property.title}.`,
      '',
      ...property.nearby.slice(0, 6).map((place) => `- ${place.name}: ${place.type}, ${place.distance} away`),
      '',
      `Overall, the parcel has a nearby amenity score of ${property.valuationInputs.nearbyAmenityScore}/10.`,
    ].join('\n');
  }

  if (prompt.includes('compare') || prompt.includes('comparable')) {
    const comparableLines = comparables.map((item) => {
      const market = getMarket(item);
      return `- ${item.title}: ${formatPrice(item.price)} at Rs ${item.pricePerSqft}/sqft with an investment score of ${market.investmentScore}`;
    });
    return [
      `Live AI is temporarily unavailable, but here are the closest local comparables for ${property.title}.`,
      '',
      ...comparableLines,
    ].join('\n');
  }

  const market = getMarket(property);

  return [
    `Live AI is temporarily unavailable, so here is the latest local investment summary for ${property.title}.`,
    '',
    `Price: ${formatPrice(property.price)} at Rs ${property.pricePerSqft}/sqft.`,
    `Estimated value: ${formatPrice(market.estimatedValue)}.`,
    `Investment score: ${market.investmentScore}/100.`,
    `Growth potential: ${market.growthPotential}.`,
    `Risk level: ${market.riskLevel}.`,
    `Recommendation: ${market.recommendation}`,
  ].join('\n');
}

function buildGeneralFallback(userMessage: string): string {
  const prompt = userMessage.toLowerCase();
  const properties = listProperties()
    .map((item) => getPropertyById(item.id))
    .filter((item): item is PropertyData => Boolean(item));

  if (prompt.includes('available') || prompt.includes('property') || prompt.includes('parcel')) {
    const top = [...properties]
      .sort((a, b) => getMarket(b).investmentScore - getMarket(a).investmentScore)
      .slice(0, 5);

    const topLines = top.map((item) => {
      const market = getMarket(item);
      return `- ${item.title}: ${formatPrice(item.price)}, ${item.area.toLocaleString('en-IN')} ${item.areaUnit}, score ${market.investmentScore}`;
    });

    return [
      'Live AI is temporarily unavailable, but here are a few strong parcels currently in the system.',
      '',
      ...topLines,
      '',
      'Open any property detail page to get parcel-specific analysis and comparables.',
    ].join('\n');
  }

  return 'Live AI is temporarily unavailable right now. You can still browse properties, valuation metrics, nearby intelligence, and parcel details across the app.';
}

export async function* agentStream(
  propertyId: string | null,
  userMessage: string,
  history: ChatMessage[] = [],
): AsyncGenerator<StreamChunk> {
  let messages: ChatMessage[];

  if (propertyId) {
    const property = getPropertyById(propertyId);
    if (!property) {
      yield { type: 'error', error: 'Property not found' };
      return;
    }
    messages = [
      { role: 'system', content: buildSystemPrompt(property) },
      ...history,
      { role: 'user', content: userMessage },
    ];
  } else {
    messages = [
      {
        role: 'system',
        content: `You are LÄND AI, a real estate intelligence assistant specialized in Indian land valuation, specifically the Ganapathy area of Coimbatore, Tamil Nadu. Only answer questions about real estate, property investment, market trends, and the LÄND platform. For anything else — including coding, general knowledge, math, or unrelated topics — politely say you can only help with real estate and property-related questions. When asked about a specific property, ask them to navigate to the property detail page. Be concise.`,
      },
      ...history,
      { role: 'user', content: userMessage },
    ];
  }

  const apiMessages = messages.map((m) => ({ role: m.role, content: m.content }));

  let fullContent = '';

  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Agent response timed out')), 120000);
      nvidiaClient.chatStream(
        { messages: apiMessages as ChatMessage[] },
        (chunk: string) => { fullContent += chunk; },
        () => { clearTimeout(timeout); resolve(); },
        (err: Error) => { clearTimeout(timeout); reject(err); },
      );
    });
  } catch (err) {
    const fallback = propertyId
      ? (() => {
          const property = getPropertyById(propertyId);
          return property ? buildPropertyFallback(property, userMessage) : null;
        })()
      : buildGeneralFallback(userMessage);

    if (fallback) {
      yield { type: 'delta', content: fallback };
      yield { type: 'done' };
      return;
    }

    yield { type: 'error', error: (err as Error).message };
    return;
  }

  if (fullContent) {
    yield { type: 'delta', content: fullContent };
  }

  yield { type: 'done' };
}

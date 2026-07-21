import { getPropertiesBase } from '../services/api-base.js';

/**
 * Land Intelligence - Properties Store
 * Mutable, localStorage-backed store with deterministic valuation.
 * All mutations save to localStorage. AI scores auto-recompute on save.
 */

const STORAGE_KEY = 'land_properties_v1';
const STORAGE_DEFAULTS_KEY = 'land_properties_defaults_v1';

const PROPERTIES_API_BASE = getPropertiesBase();

let storeInitialized = false;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value, step) {
  return Math.round(value / step) * step;
}

function formatPercentRange(score) {
  if (score >= 85) return '15-18% annually';
  if (score >= 75) return '12-15% annually';
  if (score >= 65) return '9-12% annually';
  return '6-9% annually';
}

function getGrowthPotential(score) {
  if (score >= 85) return 'Very High';
  if (score >= 75) return 'High';
  if (score >= 65) return 'Moderate-High';
  if (score >= 55) return 'Moderate';
  return 'Steady';
}

function getRiskLevel(investmentScore) {
  if (investmentScore >= 75) return 'Low';
  if (investmentScore >= 60) return 'Medium';
  return 'High';
}

function getRecommendation(score, propertyType) {
  if (score >= 85) {
    return `Excellent investment candidate for ${propertyType.toLowerCase()} development with strong medium-term upside.`;
  }
  if (score >= 75) {
    return `Strong buy for buyers seeking a balanced ${propertyType.toLowerCase()} parcel with good connectivity and defensible pricing.`;
  }
  if (score >= 65) {
    return `Good end-use and selective investment opportunity. Best suited for buyers who prioritize location stability over aggressive upside.`;
  }
  return `Speculative or patient-horizon play. Suitable only if the buyer is comfortable with slower realization and location-specific risk.`;
}

function createAiAnalysis(property, model) {
  const roadStrength =
    property.valuationInputs.roadWidthFt >= 35
      ? `Wide ${property.valuationInputs.roadWidthFt} ft road access improves development flexibility`
      : `Existing ${property.valuationInputs.roadWidthFt} ft road access remains workable for current parcel use`;
  const amenityStrength =
    property.valuationInputs.nearbyAmenityScore >= 8
      ? 'Dense surrounding amenity network supports stronger buyer confidence'
      : 'Nearby social infrastructure is serviceable but not premium';
  const utilityStrength =
    property.valuationInputs.utilityScore >= 8
      ? 'Water, electricity, and drainage readiness reduce activation friction'
      : 'Utility readiness may require phased upgrades';

  const strengths = [
    roadStrength,
    amenityStrength,
    utilityStrength,
    `Location desirability score of ${property.valuationInputs.locationScore}/10 anchors long-term demand`,
  ];

  if (property.valuationInputs.developmentScore >= 8) {
    strengths.push('Development momentum in the corridor improves resale confidence');
  }

  const weaknesses = [];
  if (property.valuationInputs.roadWidthFt < 24) {
    weaknesses.push('Narrower road access constrains larger-format development');
  }
  if (property.valuationInputs.utilityScore < 7) {
    weaknesses.push('Utility coverage is not yet fully premium-grade');
  }
  if (property.valuationInputs.legalRiskScore > 5) {
    weaknesses.push('Legal and conversion diligence remains a visible buyer concern');
  }
  if (property.area < 2000) {
    weaknesses.push('Compact site area limits high-scale build programs');
  }
  if (weaknesses.length === 0) {
    weaknesses.push('Pricing discipline is still required because high-demand submarkets invite premium expectations');
  }

  const opportunities = [
    `Growth score of ${model.growthScore} suggests continued momentum if corridor infrastructure keeps improving`,
    `Estimated value spread versus asking price leaves a ${model.estimatedValue >= property.price ? 'positive' : 'tight'} negotiation story for the demo`,
  ];

  if (property.valuationInputs.locationScore >= 8) {
    opportunities.push('High-connectivity catchments support stronger end-user and rental demand');
  }
  if (property.propertyType.toLowerCase().includes('commercial')) {
    opportunities.push('Commercial frontage can unlock stronger rental or mixed-use returns');
  }

  const risks = [
    `Risk score of ${model.riskScore} indicates that final transaction quality still depends on title verification and micro-market pricing discipline`,
  ];
  if (property.valuationInputs.legalRiskScore >= 6) {
    risks.push('Regulatory or conversion checks should be completed before presenting this as an immediate build-ready asset');
  }
  if (property.valuationInputs.locationScore <= 6) {
    risks.push('Lower location strength means appreciation may lag the best-performing Ganapathy corridors');
  }

  return {
    summary: `${property.title} is evaluated using deterministic location, access, utility, amenity, and development signals. The model assigns an investment score of ${model.investmentScore}/100 and an estimated value of ${formatPrice(model.estimatedValue)} based on current parcel readiness rather than speculative hype.`,
    strengths,
    weaknesses,
    opportunities,
    risks,
  };
}

function evaluateProperty(property) {
  const inputs = property.valuationInputs;
  const roadScore = clamp(inputs.roadWidthFt / 5, 1, 10);
  const areaScore = clamp(
    property.area >= 3000 ? 9 : property.area >= 2200 ? 8 : property.area >= 1800 ? 7 : 6,
    1,
    10,
  );

  const investmentScore = Math.round(
    inputs.locationScore * 2.4 +
      roadScore * 1.1 +
      inputs.nearbyAmenityScore * 1.5 +
      inputs.utilityScore * 1.1 +
      inputs.developmentScore * 1.6 +
      areaScore * 0.8 -
      inputs.legalRiskScore * 1.1,
  );

  const growthScore = clamp(
    Math.round(
      inputs.locationScore * 4 +
        inputs.developmentScore * 3 +
        inputs.nearbyAmenityScore * 2 +
        roadScore * 1.5,
    ),
    48,
    96,
  );

  const riskScore = clamp(
    Math.round(
      inputs.legalRiskScore * 7 +
        (10 - inputs.utilityScore) * 2 +
        (10 - inputs.locationScore) * 1.5,
    ),
    18,
    78,
  );

  const qualityMultiplier =
    0.72 +
    inputs.locationScore * 0.032 +
    inputs.nearbyAmenityScore * 0.018 +
    inputs.utilityScore * 0.014 +
    inputs.developmentScore * 0.02 +
    roadScore * 0.012 -
    inputs.legalRiskScore * 0.01;

  const estimatedValue = roundTo(property.area * property.pricePerSqft * qualityMultiplier, 10000);
  const clampedInvestment = clamp(investmentScore, 40, 95);

  const market = {
    estimatedValue,
    investmentScore: clampedInvestment,
    growthPotential: getGrowthPotential(growthScore),
    riskLevel: getRiskLevel(clampedInvestment),
    appreciationRate: formatPercentRange(growthScore),
    recommendation: getRecommendation(clampedInvestment, property.propertyType),
  };

  const aiModel = {
    estimatedValue,
    investmentScore: clampedInvestment,
    growthScore,
    riskScore,
  };

  return {
    ...property,
    roadWidth: `${inputs.roadWidthFt} ft (${property.roadSurface})`,
    market,
    aiModel,
    aiAnalysis: createAiAnalysis(property, aiModel),
  };
}

// ─── Default raw properties (10 parcels) ───────────────────────────────────

const defaultRawProperties = [
  {
    id: 'prop-1',
    title: 'Prime Residential Plot - Ganapathy Main Road',
    surveyNo: 'S.No. 142/3A',
    address: 'Ganapathy Main Road, near Ganapathy Bus Stand, Coimbatore - 641006',
    locality: 'Ganapathy Main Road',
    lat: 11.0251,
    lng: 76.9674,
    area: 2400,
    areaUnit: 'sq ft',
    price: 7200000,
    pricePerSqft: 3000,
    propertyType: 'Residential',
    zoning: 'Residential Zone',
    roadSurface: 'Tar Road',
    facing: 'East',
    elevation: 'Flat terrain',
    waterSource: 'Corporation water + Borewell',
    electricity: 'TANGEDCO connected',
    drainage: 'Underground drainage available',
    valuationInputs: {
      locationScore: 8.6,
      roadWidthFt: 40,
      nearbyAmenityScore: 8.7,
      utilityScore: 8.9,
      developmentScore: 8.2,
      legalRiskScore: 2.6,
    },
    nearby: [
      { name: 'Ganapathy Bus Stand', category: 'transport', distance: '200m', type: 'Bus Stop' },
      { name: 'GRG Matriculation School', category: 'education', distance: '500m', type: 'School' },
      { name: 'KG Hospital', category: 'health', distance: '2.1 km', type: 'Hospital' },
      { name: 'Brookefields Mall', category: 'commercial', distance: '3.5 km', type: 'Mall' },
      { name: 'VOC Park', category: 'recreation', distance: '1.8 km', type: 'Park' },
      { name: 'Indian Bank - Ganapathy', category: 'finance', distance: '300m', type: 'Bank' },
      { name: 'Ganapathy Post Office', category: 'government', distance: '400m', type: 'Post Office' },
      { name: 'HP Petrol Bunk', category: 'utility', distance: '600m', type: 'Fuel Station' },
    ],
    owner: 'R. Venkatesh & Family',
    registrationDate: '2019-08-14',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Property Tax Receipt', type: 'tax', status: 'Available' },
    ],
  },
  {
    id: 'prop-2',
    title: 'Corner Plot - Sathy Road Junction',
    surveyNo: 'S.No. 87/1B',
    address: 'Sathy Main Road, near Cheran Ma Nagar, Coimbatore - 641006',
    locality: 'Sathy Main Road',
    lat: 11.0285,
    lng: 76.958,
    area: 3200,
    areaUnit: 'sq ft',
    price: 11200000,
    pricePerSqft: 3500,
    propertyType: 'Mixed Use',
    zoning: 'Commercial Zone',
    roadSurface: 'NH Corridor',
    facing: 'North-East',
    elevation: 'Slight slope',
    waterSource: 'Corporation water',
    electricity: 'TANGEDCO - 3 phase available',
    drainage: 'Underground drainage',
    valuationInputs: {
      locationScore: 9.1,
      roadWidthFt: 60,
      nearbyAmenityScore: 8.9,
      utilityScore: 8.6,
      developmentScore: 9.2,
      legalRiskScore: 4.9,
    },
    nearby: [
      { name: 'Cheran Ma Nagar Bus Stop', category: 'transport', distance: '150m', type: 'Bus Stop' },
      { name: 'SSFN College of Arts & Science', category: 'education', distance: '800m', type: 'College' },
      { name: 'KMCH Specialty Hospital', category: 'health', distance: '3.2 km', type: 'Hospital' },
      { name: 'Fun Republic Mall', category: 'commercial', distance: '2.8 km', type: 'Mall' },
      { name: 'Nehru Stadium', category: 'recreation', distance: '4 km', type: 'Stadium' },
      { name: 'SBI - Cheran Ma Nagar Branch', category: 'finance', distance: '250m', type: 'Bank' },
      { name: 'Coimbatore North Taluk Office', category: 'government', distance: '1.5 km', type: 'Government' },
      { name: 'Coimbatore Junction Railway', category: 'transport', distance: '5.5 km', type: 'Railway' },
    ],
    owner: 'K. Mahadevan (TRust Holdings Pvt Ltd)',
    registrationDate: '2021-03-22',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Building Approval Plan', type: 'approval', status: 'Pending' },
    ],
  },
  {
    id: 'prop-3',
    title: 'Quiet Residential Land - Vinayagapuram',
    surveyNo: 'S.No. 203/7',
    address: 'Vinayagapuram 2nd Street, Ganapathy, Coimbatore - 641006',
    locality: 'Vinayagapuram',
    lat: 11.023,
    lng: 76.971,
    area: 1800,
    areaUnit: 'sq ft',
    price: 4500000,
    pricePerSqft: 2500,
    propertyType: 'Residential',
    zoning: 'Residential Zone',
    roadSurface: 'Concrete Road',
    facing: 'South',
    elevation: 'Flat terrain',
    waterSource: 'Borewell',
    electricity: 'TANGEDCO connected',
    drainage: 'Open drainage',
    valuationInputs: {
      locationScore: 6.8,
      roadWidthFt: 20,
      nearbyAmenityScore: 6.9,
      utilityScore: 5.9,
      developmentScore: 6.5,
      legalRiskScore: 3.1,
    },
    nearby: [
      { name: 'Vinayagapuram Bus Stop', category: 'transport', distance: '100m', type: 'Bus Stop' },
      { name: 'Shri Nehru Vidyalaya Matriculation School', category: 'education', distance: '600m', type: 'School' },
      { name: 'G. Kuppuswamy Naidu Memorial Hospital', category: 'health', distance: '1.8 km', type: 'Hospital' },
      { name: 'Amma Mess & Tiffin Centre', category: 'commercial', distance: '200m', type: 'Restaurant' },
      { name: 'Sri Ganapathy Temple', category: 'recreation', distance: '400m', type: 'Temple' },
      { name: 'Indian Overseas Bank - Ganapathy', category: 'finance', distance: '500m', type: 'Bank' },
    ],
    owner: 'S. Lakshmi Narayanan',
    registrationDate: '2017-11-05',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Available' },
    ],
  },
  {
    id: 'prop-4',
    title: 'Premium Villa Plot - NGGO Colony',
    surveyNo: 'S.No. 315/2',
    address: 'NGGO Colony Main Road, Ganapathy, Coimbatore - 641006',
    locality: 'NGGO Colony',
    lat: 11.0195,
    lng: 76.965,
    area: 4000,
    areaUnit: 'sq ft',
    price: 16000000,
    pricePerSqft: 4000,
    propertyType: 'Residential - Villa',
    zoning: 'Residential Premium',
    roadSurface: 'Tar Road',
    facing: 'West',
    elevation: 'Elevated plot',
    waterSource: 'Corporation water + Borewell',
    electricity: 'TANGEDCO - 3 phase',
    drainage: 'Underground drainage',
    valuationInputs: {
      locationScore: 8.9,
      roadWidthFt: 30,
      nearbyAmenityScore: 8.1,
      utilityScore: 8.8,
      developmentScore: 8.4,
      legalRiskScore: 4.2,
    },
    nearby: [
      { name: 'NGGO Colony Bus Stop', category: 'transport', distance: '200m', type: 'Bus Stop' },
      { name: 'SSVM Institutions', category: 'education', distance: '1.2 km', type: 'School' },
      { name: 'PSG Hospital', category: 'health', distance: '2.5 km', type: 'Hospital' },
      { name: 'D.B. Jain College', category: 'education', distance: '1 km', type: 'College' },
      { name: 'Ganapathy Market', category: 'commercial', distance: '800m', type: 'Market' },
      { name: 'HDFC Bank - NGGO Colony', category: 'finance', distance: '400m', type: 'Bank' },
      { name: 'Saibaba Colony', category: 'residential', distance: '1.5 km', type: 'Neighborhood' },
      { name: 'Coimbatore International Airport', category: 'transport', distance: '12 km', type: 'Airport' },
    ],
    owner: 'M. Karthik Reddy',
    registrationDate: '2022-06-18',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Property Tax Receipt', type: 'tax', status: 'Verified' },
      { name: 'Building Approval Plan', type: 'approval', status: 'Available' },
    ],
  },
  {
    id: 'prop-5',
    title: 'Agricultural Land - Narasimhanaickenpalayam',
    surveyNo: 'S.No. 56/4',
    address: 'Narasimhanaickenpalayam Road, Ganapathy Outskirts, Coimbatore - 641020',
    locality: 'Narasimhanaickenpalayam',
    lat: 11.034,
    lng: 76.952,
    area: 21780,
    areaUnit: 'sq ft',
    price: 8712000,
    pricePerSqft: 400,
    propertyType: 'Agricultural',
    zoning: 'Agricultural Zone',
    roadSurface: 'Mud Road',
    facing: 'North',
    elevation: 'Slightly undulating',
    waterSource: 'Open well + Canal irrigation',
    electricity: 'Agricultural EB connection',
    drainage: 'Natural drainage',
    valuationInputs: {
      locationScore: 5.4,
      roadWidthFt: 15,
      nearbyAmenityScore: 4.8,
      utilityScore: 5.1,
      developmentScore: 7.2,
      legalRiskScore: 7.8,
    },
    nearby: [
      { name: 'Narasimhanaickenpalayam Bus Stop', category: 'transport', distance: '800m', type: 'Bus Stop' },
      { name: 'Government Higher Secondary School', category: 'education', distance: '1.5 km', type: 'School' },
      { name: 'PHC - Narasimhanaickenpalayam', category: 'health', distance: '1.2 km', type: 'Clinic' },
      { name: 'Noyyal River', category: 'recreation', distance: '2 km', type: 'River' },
      { name: 'Agricultural Cooperative Society', category: 'government', distance: '1 km', type: 'Government' },
    ],
    owner: 'A. Chidambaram (Agricultural Trust)',
    registrationDate: '2015-02-28',
    encumbrance: 'Minor liens',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Available' },
      { name: 'Land Use Certificate', type: 'landuse', status: 'Pending' },
      { name: 'Farmer Certificate', type: 'farmer', status: 'Verified' },
    ],
  },
  {
    id: 'prop-6',
    title: 'Commercial Plot - Bharathi Nagar',
    surveyNo: 'S.No. 188/5A',
    address: 'Bharathi Nagar Main Road, Ganapathy, Coimbatore - 641006',
    locality: 'Bharathi Nagar',
    lat: 11.022,
    lng: 76.959,
    area: 1500,
    areaUnit: 'sq ft',
    price: 6750000,
    pricePerSqft: 4500,
    propertyType: 'Commercial',
    zoning: 'Commercial Zone',
    roadSurface: 'Tar Road',
    facing: 'North',
    elevation: 'Flat terrain',
    waterSource: 'Corporation water',
    electricity: 'TANGEDCO - 3 phase',
    drainage: 'Underground drainage',
    valuationInputs: {
      locationScore: 8.1,
      roadWidthFt: 35,
      nearbyAmenityScore: 8.2,
      utilityScore: 8.5,
      developmentScore: 7.8,
      legalRiskScore: 4.7,
    },
    nearby: [
      { name: 'Bharathi Nagar Bus Stop', category: 'transport', distance: '100m', type: 'Bus Stop' },
      { name: 'Rathinam College of Arts & Science', category: 'education', distance: '2 km', type: 'College' },
      { name: 'Lotus Eye Hospital', category: 'health', distance: '1.5 km', type: 'Hospital' },
      { name: 'Reliance Smart Point', category: 'commercial', distance: '300m', type: 'Retail' },
      { name: 'Coimbatore City Corporation Office', category: 'government', distance: '2.5 km', type: 'Government' },
      { name: 'Axis Bank - Ganapathy Branch', category: 'finance', distance: '200m', type: 'Bank' },
      { name: 'BSNL Exchange - Ganapathy', category: 'utility', distance: '500m', type: 'Telecom' },
    ],
    owner: 'Vijayalakshmi Enterprises Pvt Ltd',
    registrationDate: '2020-09-10',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Trade License', type: 'license', status: 'Available' },
    ],
  },
  {
    id: 'prop-7',
    title: 'Compact Residential Plot - Keel SOMASUNDARAM Road',
    surveyNo: 'S.No. 411/2',
    address: 'Keel Somasundaram Road, Near Singanallur Junction, Coimbatore - 641005',
    locality: 'Singanallur',
    lat: 11.016,
    lng: 77.945,
    area: 1200,
    areaUnit: 'sq ft',
    price: 3840000,
    pricePerSqft: 3200,
    propertyType: 'Residential',
    zoning: 'Residential Zone',
    roadSurface: 'Concrete Road',
    facing: 'South-East',
    elevation: 'Flat terrain',
    waterSource: 'Borewell',
    electricity: 'TANGEDCO connected',
    drainage: 'Open drainage',
    valuationInputs: {
      locationScore: 6.2,
      roadWidthFt: 18,
      nearbyAmenityScore: 7.4,
      utilityScore: 6.8,
      developmentScore: 7.0,
      legalRiskScore: 3.8,
    },
    nearby: [
      { name: 'Singanallur Bus Stand', category: 'transport', distance: '350m', type: 'Bus Stop' },
      { name: 'Sri Venkateswara Matriculation School', category: 'education', distance: '700m', type: 'School' },
      { name: 'KMCH Singanallur Clinic', category: 'health', distance: '900m', type: 'Clinic' },
      { name: 'Reliance Mart', category: 'commercial', distance: '1 km', type: 'Retail' },
      { name: 'Vellalore Lake', category: 'recreation', distance: '2.5 km', type: 'Lake' },
      { name: 'Canara Bank - Singanallur', category: 'finance', distance: '400m', type: 'Bank' },
    ],
    owner: 'P. Balasubramanian',
    registrationDate: '2018-07-15',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Available' },
    ],
  },
  {
    id: 'prop-8',
    title: 'Large Residential Land - Vadakovai East',
    surveyNo: 'S.No. 89/1A',
    address: 'Vadakovai East Main Road, near VOC Park, Coimbatore - 641006',
    locality: 'Vadakovai',
    lat: 11.0305,
    lng: 76.975,
    area: 5500,
    areaUnit: 'sq ft',
    price: 22000000,
    pricePerSqft: 4000,
    propertyType: 'Residential',
    zoning: 'Residential Zone',
    roadSurface: 'Tar Road',
    facing: 'East',
    elevation: 'Flat terrain',
    waterSource: 'Corporation water + Borewell',
    electricity: 'TANGEDCO - 3 phase',
    drainage: 'Underground drainage',
    valuationInputs: {
      locationScore: 8.3,
      roadWidthFt: 45,
      nearbyAmenityScore: 8.5,
      utilityScore: 8.7,
      developmentScore: 8.0,
      legalRiskScore: 3.5,
    },
    nearby: [
      { name: 'Vadakovai Bus Stop', category: 'transport', distance: '180m', type: 'Bus Stop' },
      { name: 'PSG College of Arts and Science', category: 'education', distance: '1.8 km', type: 'College' },
      { name: 'KG Hospital Specialty', category: 'health', distance: '2.3 km', type: 'Hospital' },
      { name: 'Brookefields Mall', category: 'commercial', distance: '2.7 km', type: 'Mall' },
      { name: 'VOC Park & Zoo', category: 'recreation', distance: '800m', type: 'Park' },
      { name: 'Indian Bank - Vadakovai', category: 'finance', distance: '250m', type: 'Bank' },
      { name: 'Coimbatore South Taluk Office', category: 'government', distance: '1.2 km', type: 'Government' },
      { name: 'Sakthi Mission Hospital', category: 'health', distance: '1.5 km', type: 'Hospital' },
    ],
    owner: 'R. Krishnan & Sisters',
    registrationDate: '2020-01-30',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Property Tax Receipt', type: 'tax', status: 'Verified' },
      { name: 'Building Approval Plan', type: 'approval', status: 'Available' },
    ],
  },
  {
    id: 'prop-9',
    title: 'Industrial / Warehouse Plot - IDMC Industrial Estate',
    surveyNo: 'S.No. 22/3B',
    address: 'IDMC Industrial Estate, Kurichi, Ganapathy Post, Coimbatore - 641006',
    locality: 'Kurichi',
    lat: 11.038,
    lng: 76.948,
    area: 12000,
    areaUnit: 'sq ft',
    price: 28800000,
    pricePerSqft: 2400,
    propertyType: 'Industrial',
    zoning: 'Industrial Zone',
    roadSurface: 'Concrete Road',
    facing: 'North',
    elevation: 'Flat terrain',
    waterSource: 'Borewell + Industrial connection',
    electricity: 'TANGEDCO - HT Industrial connection',
    drainage: 'Sewage treatment plant',
    valuationInputs: {
      locationScore: 7.2,
      roadWidthFt: 50,
      nearbyAmenityScore: 5.5,
      utilityScore: 7.8,
      developmentScore: 8.5,
      legalRiskScore: 6.1,
    },
    nearby: [
      { name: 'Kurichi Industrial Bus Stop', category: 'transport', distance: '300m', type: 'Bus Stop' },
      { name: 'Government ITI - Kurichi', category: 'education', distance: '1 km', type: 'Institute' },
      { name: 'Kauvery Hospital - Vadavalli', category: 'health', distance: '3.5 km', type: 'Hospital' },
      { name: 'Kurichi Industrial Co-operative', category: 'commercial', distance: '500m', type: 'Cooperative' },
      { name: 'Noyyal River Industrial Canal', category: 'utility', distance: '1.5 km', type: 'Canal' },
      { name: 'District Industries Centre', category: 'government', distance: '2 km', type: 'Government' },
    ],
    owner: 'Sri Balaji Warehousing Solutions Ltd',
    registrationDate: '2019-12-05',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Factory License', type: 'factory', status: 'Verified' },
      { name: 'Pollution Control Board NOC', type: 'noc', status: 'Available' },
      { name: 'Building Approval Plan', type: 'approval', status: 'Verified' },
    ],
  },
  {
    id: 'prop-10',
    title: 'Premium Commercial Shop Plot - Town Hall Road',
    surveyNo: 'S.No. 134/5',
    address: 'Town Hall Road, Near Oppanakara Street, Coimbatore - 641001',
    locality: 'Town Hall Road',
    lat: 11.016,
    lng: 76.969,
    area: 900,
    areaUnit: 'sq ft',
    price: 5850000,
    pricePerSqft: 6500,
    propertyType: 'Commercial',
    zoning: 'Commercial Zone',
    roadSurface: 'Tar Road',
    facing: 'South',
    elevation: 'Flat terrain',
    waterSource: 'Corporation water',
    electricity: 'TANGEDCO - 3 phase commercial',
    drainage: 'Underground drainage',
    valuationInputs: {
      locationScore: 9.4,
      roadWidthFt: 55,
      nearbyAmenityScore: 9.3,
      utilityScore: 9.0,
      developmentScore: 9.5,
      legalRiskScore: 3.2,
    },
    nearby: [
      { name: 'Town Hall Bus Stop', category: 'transport', distance: '50m', type: 'Bus Stop' },
      { name: 'PSG College of Commerce', category: 'education', distance: '1.2 km', type: 'College' },
      { name: 'KG Hospital - Main', category: 'health', distance: '2 km', type: 'Hospital' },
      { name: 'Coimbatore Big Bazaar', category: 'commercial', distance: '400m', type: 'Retail' },
      { name: 'Oppanakara Street Market', category: 'commercial', distance: '200m', type: 'Market' },
      { name: 'City Union Bank - Town Hall', category: 'finance', distance: '80m', type: 'Bank' },
      { name: 'Coimbatore City Municipal Office', category: 'government', distance: '1.5 km', type: 'Government' },
      { name: 'Reliance Jio Tower', category: 'utility', distance: '300m', type: 'Telecom' },
    ],
    owner: 'T. Gopalakrishnan (Family Trust)',
    registrationDate: '2023-05-20',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Property Tax Receipt', type: 'tax', status: 'Verified' },
      { name: 'Trade License', type: 'license', status: 'Verified' },
    ],
  },
  {
    id: 'prop-11',
    title: 'Residential Plot in Gounder Mill Area',
    surveyNo: 'S.No. 267/3',
    address: 'Gounder Mill Road, near Gounder Koot Road Junction, Coimbatore - 641029',
    locality: 'Gounder Mill',
    lat: 11.012,
    lng: 76.958,
    area: 2100,
    areaUnit: 'sq ft',
    price: 5670000,
    pricePerSqft: 2700,
    propertyType: 'Residential',
    zoning: 'Residential Zone',
    roadSurface: 'Concrete Road',
    facing: 'West',
    elevation: 'Flat terrain',
    waterSource: 'Borewell',
    electricity: 'TANGEDCO connected',
    drainage: 'Open drainage',
    valuationInputs: {
      locationScore: 6.5,
      roadWidthFt: 22,
      nearbyAmenityScore: 6.2,
      utilityScore: 6.0,
      developmentScore: 6.8,
      legalRiskScore: 4.4,
    },
    nearby: [
      { name: 'Gounder Mill Bus Stop', category: 'transport', distance: '250m', type: 'Bus Stop' },
      { name: 'Nava India Matriculation School', category: 'education', distance: '900m', type: 'School' },
      { name: 'Vishal Medical Centre', category: 'health', distance: '600m', type: 'Clinic' },
      { name: 'Texmo Industries (Industrial Area)', category: 'commercial', distance: '1.5 km', type: 'Industry' },
      { name: 'Fun Republic Mall', category: 'commercial', distance: '3 km', type: 'Mall' },
      { name: 'Bank of Baroda - Brooke Bond', category: 'finance', distance: '400m', type: 'Bank' },
    ],
    owner: 'C. Ramachandran',
    registrationDate: '2016-04-12',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Available' },
    ],
  },
  {
    id: 'prop-12',
    title: 'Corner Residential Plot - Koundampalayam',
    surveyNo: 'S.No. 48/2A',
    address: 'Koundampalayam Ring Road, near Koundampalayam Temple, Coimbatore - 641030',
    locality: 'Koundampalayam',
    lat: 11.008,
    lng: 76.972,
    area: 2800,
    areaUnit: 'sq ft',
    price: 9520000,
    pricePerSqft: 3400,
    propertyType: 'Residential',
    zoning: 'Residential Zone',
    roadSurface: 'Tar Road',
    facing: 'North-East',
    elevation: 'Slight slope',
    waterSource: 'Corporation water + Borewell',
    electricity: 'TANGEDCO - 3 phase',
    drainage: 'Underground drainage',
    valuationInputs: {
      locationScore: 7.8,
      roadWidthFt: 35,
      nearbyAmenityScore: 7.6,
      utilityScore: 7.9,
      developmentScore: 8.3,
      legalRiskScore: 4.0,
    },
    nearby: [
      { name: 'Koundampalayam Bus Stop', category: 'transport', distance: '200m', type: 'Bus Stop' },
      { name: 'Koundampalayam Government Higher Secondary School', category: 'education', distance: '700m', type: 'School' },
      { name: 'PSG Hospitals - Koundampalayam Clinic', category: 'health', distance: '1.2 km', type: 'Clinic' },
      { name: 'Koundampalayam Temple', category: 'recreation', distance: '300m', type: 'Temple' },
      { name: 'Reliance Fresh - Koundampalayam', category: 'commercial', distance: '500m', type: 'Retail' },
      { name: 'ICICI Bank - Koundampalayam', category: 'finance', distance: '350m', type: 'Bank' },
      { name: 'Koundampalayam Park', category: 'recreation', distance: '600m', type: 'Park' },
    ],
    owner: 'N. Kavitha',
    registrationDate: '2021-11-08',
    encumbrance: 'Clear',
    documents: [
      { name: 'Sale Deed', type: 'ownership', status: 'Verified' },
      { name: 'Encumbrance Certificate', type: 'ec', status: 'Verified' },
      { name: 'Patta / Chitta', type: 'patta', status: 'Verified' },
      { name: 'Property Tax Receipt', type: 'tax', status: 'Available' },
    ],
  },
];

// ─── Store management ─────────────────────────────────────────────────────────

function loadProperties() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fall through to defaults
  }
  return null;
}

function saveProperties(props) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(props));
}

async function requestProperties(path = '', options = {}) {
  const res = await fetch(`${PROPERTIES_API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || `Property request failed with ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

function seedDefaults() {
  localStorage.setItem(STORAGE_DEFAULTS_KEY, JSON.stringify(defaultRawProperties));
}

// Initialize defaults if first run
if (!localStorage.getItem(STORAGE_DEFAULTS_KEY)) {
  seedDefaults();
}

// Load from localStorage or use defaults
let _properties = (loadProperties() || defaultRawProperties).map(evaluateProperty);

export async function initializePropertiesStore() {
  if (storeInitialized) return _properties;

  try {
    const remoteProperties = await requestProperties();
    if (Array.isArray(remoteProperties) && remoteProperties.length > 0) {
      saveProperties(remoteProperties);
      _properties = remoteProperties.map(evaluateProperty);
      storeInitialized = true;
      return _properties;
    }
  } catch {
    // Fall back to local cache/defaults for frontend continuity.
  }

  _properties = (loadProperties() || defaultRawProperties).map(evaluateProperty);
  storeInitialized = true;
  return _properties;
}

// ─── Public read API ──────────────────────────────────────────────────────────

export const properties = _properties;

export function getPropertyById(id) {
  return _properties.find((p) => p.id === id);
}

export function searchProperties(queryOrOptions = '') {
  const options = typeof queryOrOptions === 'string'
    ? { query: queryOrOptions }
    : queryOrOptions;

  const {
    query = '',
    minArea,
    maxArea,
    minPrice,
    maxPrice,
    zoning,
    locality,
    favoritedIds,
  } = options;

  let results = [..._properties];

  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    results = results.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.surveyNo.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.propertyType.toLowerCase().includes(q) ||
        (p.locality || '').toLowerCase().includes(q),
    );
  }

  if (minArea != null) results = results.filter((p) => p.area >= minArea);
  if (maxArea != null) results = results.filter((p) => p.area <= maxArea);
  if (minPrice != null) results = results.filter((p) => p.price >= minPrice);
  if (maxPrice != null) results = results.filter((p) => p.price <= maxPrice);
  if (zoning && zoning !== 'all') results = results.filter((p) => p.zoning === zoning);
  if (locality && locality !== 'all') results = results.filter((p) => p.locality === locality);
  if (favoritedIds && favoritedIds.length > 0) {
    results = results.filter((p) => favoritedIds.includes(p.id));
  }

  return results;
}

export function getUniqueLocalities() {
  return [...new Set(_properties.map((p) => p.locality).filter(Boolean))].sort();
}

export function getUniqueZonings() {
  return [...new Set(_properties.map((p) => p.zoning))].sort();
}

export function formatPrice(num) {
  if (num >= 10000000) return `Rs ${(num / 10000000).toFixed(1)} Cr`;
  if (num >= 100000) return `Rs ${(num / 100000).toFixed(1)} L`;
  return `Rs ${num.toLocaleString('en-IN')}`;
}

// ─── Mutation API ────────────────────────────────────────────────────────────

export async function addProperty(rawData) {
  const created = await requestProperties('', {
    method: 'POST',
    body: JSON.stringify({
      ...rawData,
      pricePerSqft: rawData.pricePerSqft || Math.round(rawData.price / rawData.area),
    }),
  });
  const evaluated = evaluateProperty(created);
  _properties.push(evaluated);
  saveProperties(_properties.map(serializeProperty));
  return evaluated;
}

export async function updateProperty(id, changes) {
  const updatedRaw = await requestProperties(`/${id}`, {
    method: 'PUT',
    body: JSON.stringify(changes),
  });
  const idx = _properties.findIndex((p) => p.id === id);
  const updated = evaluateProperty(updatedRaw);
  if (idx === -1) {
    _properties.push(updated);
  } else {
    _properties[idx] = updated;
  }
  saveProperties(_properties.map(serializeProperty));
  return updated;
}

export async function deleteProperty(id) {
  await requestProperties(`/${id}`, {
    method: 'DELETE',
  });
  const idx = _properties.findIndex((p) => p.id === id);
  if (idx !== -1) {
    _properties.splice(idx, 1);
    saveProperties(_properties.map(serializeProperty));
  }
  return true;
}

export function resetProperties() {
  _properties = defaultRawProperties.map(evaluateProperty);
  localStorage.removeItem(STORAGE_KEY);
  return _properties;
}

export function reloadProperties() {
  _properties = (loadProperties() || defaultRawProperties).map(evaluateProperty);
  return _properties;
}

// Strip computed fields before saving so evaluateProperty runs clean next time
function serializeProperty(p) {
  const { roadWidth, market, aiModel, aiAnalysis, ...raw } = p;
  return raw;
}

export function getAdminStats() {
  const count = _properties.length;
  const totalValue = _properties.reduce((s, p) => s + p.price, 0);
  const avgScore = count > 0 ? Math.round(_properties.reduce((s, p) => s + p.market.investmentScore, 0) / count) : 0;
  const zoningCounts = {};
  _properties.forEach((p) => {
    zoningCounts[p.zoning] = (zoningCounts[p.zoning] || 0) + 1;
  });
  const zoningLabel = Object.entries(zoningCounts)
    .map(([z, c]) => `${c} ${z}`)
    .join(', ');
  return {
    count,
    totalValue,
    avgScore,
    zoningLabel: zoningLabel || 'No data',
    zoningCounts,
  };
}

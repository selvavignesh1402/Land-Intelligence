import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { PropertyData } from '../types/index.js';

type ValuationInputs = {
  [key: string]: number;
  locationScore: number;
  roadWidthFt: number;
  nearbyAmenityScore: number;
  utilityScore: number;
  developmentScore: number;
  legalRiskScore: number;
}

interface NearbyPlace {
  name: string;
  category: string;
  distance: string;
  type: string;
}

interface RawProperty {
  id: string;
  title: string;
  surveyNo: string;
  address: string;
  locality?: string;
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
  valuationInputs: ValuationInputs;
  nearby: NearbyPlace[];
  owner: string;
  registrationDate: string;
  encumbrance: string;
  documents: { name: string; type: string; status: string; }[];
}

const STORE_PATH = resolve(process.cwd(), 'data', 'properties.json');

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function getGrowthPotential(score: number): string {
  if (score >= 85) return 'Very High';
  if (score >= 75) return 'High';
  if (score >= 65) return 'Moderate-High';
  if (score >= 55) return 'Moderate';
  return 'Steady';
}

function evaluateProperty(property: RawProperty): PropertyData {
  const inputs = property.valuationInputs;
  const roadScore = clamp(inputs.roadWidthFt / 5, 1, 10);
  const areaScore = clamp(property.area >= 3000 ? 9 : property.area >= 2200 ? 8 : property.area >= 1800 ? 7 : 6, 1, 10);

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

  return {
    ...property,
    market: {
      estimatedValue,
      investmentScore: clamp(investmentScore, 40, 95),
      growthPotential: getGrowthPotential(growthScore),
      riskLevel: investmentScore >= 75 ? 'Low' : investmentScore >= 60 ? 'Medium' : 'High',
      appreciationRate: investmentScore >= 85 ? '15-18% annually' : investmentScore >= 75 ? '12-15% annually' : investmentScore >= 65 ? '9-12% annually' : '6-9% annually',
      recommendation: '',
    },
    aiModel: {
      estimatedValue,
      investmentScore: clamp(investmentScore, 40, 95),
      growthScore,
      riskScore,
    },
  };
}

const rawProperties: RawProperty[] = [
  {
    id: 'prop-1',
    title: 'Prime Residential Plot - Ganapathy Main Road',
    surveyNo: 'S.No. 142/3A',
    address: 'Ganapathy Main Road, near Ganapathy Bus Stand, Coimbatore - 641006',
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
      { name: 'SSFN College', category: 'education', distance: '800m', type: 'College' },
      { name: 'KMCH Hospital', category: 'health', distance: '3.2 km', type: 'Hospital' },
      { name: 'Fun Republic Mall', category: 'commercial', distance: '2.8 km', type: 'Mall' },
      { name: 'Nehru Stadium', category: 'recreation', distance: '4 km', type: 'Stadium' },
      { name: 'SBI - Cheran Ma Nagar', category: 'finance', distance: '250m', type: 'Bank' },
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
      { name: 'Shri Nehru Vidyalaya', category: 'education', distance: '600m', type: 'School' },
      { name: 'G. Kuppuswamy Naidu Hospital', category: 'health', distance: '1.8 km', type: 'Hospital' },
      { name: 'Amma Mess', category: 'commercial', distance: '200m', type: 'Restaurant' },
      { name: 'Ganapathy Temple', category: 'recreation', distance: '400m', type: 'Temple' },
      { name: 'IOB - Ganapathy', category: 'finance', distance: '500m', type: 'Bank' },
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
      { name: 'HDFC Bank - NGGO', category: 'finance', distance: '400m', type: 'Bank' },
      { name: 'Saibaba Colony', category: 'residential', distance: '1.5 km', type: 'Neighborhood' },
      { name: 'Coimbatore Airport', category: 'transport', distance: '12 km', type: 'Airport' },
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
      { name: 'Government High School', category: 'education', distance: '1.5 km', type: 'School' },
      { name: 'PHC - Narasimhanaickenpalayam', category: 'health', distance: '1.2 km', type: 'Clinic' },
      { name: 'Noyyal River', category: 'recreation', distance: '2 km', type: 'River' },
      { name: 'Agricultural Cooperative', category: 'government', distance: '1 km', type: 'Government' },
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
      { name: 'Rathinam College', category: 'education', distance: '2 km', type: 'College' },
      { name: 'Lotus Eye Hospital', category: 'health', distance: '1.5 km', type: 'Hospital' },
      { name: 'Reliance Smart Point', category: 'commercial', distance: '300m', type: 'Retail' },
      { name: 'Corporation Office', category: 'government', distance: '2.5 km', type: 'Government' },
      { name: 'Axis Bank - Ganapathy', category: 'finance', distance: '200m', type: 'Bank' },
      { name: 'BSNL Exchange', category: 'utility', distance: '500m', type: 'Telecom' },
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

function cloneRawProperty(property: RawProperty): RawProperty {
  return JSON.parse(JSON.stringify(property)) as RawProperty;
}

function ensureStoreSeeded() {
  const dir = dirname(STORE_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  if (!existsSync(STORE_PATH)) {
    writeFileSync(STORE_PATH, JSON.stringify(rawProperties, null, 2), 'utf8');
  }
}

function loadStore(): RawProperty[] {
  ensureStoreSeeded();
  try {
    const raw = readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as RawProperty[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // fall through to defaults
  }
  writeFileSync(STORE_PATH, JSON.stringify(rawProperties, null, 2), 'utf8');
  return rawProperties.map(cloneRawProperty);
}

function persistStore(next: RawProperty[]) {
  propertyStore = next.map(cloneRawProperty);
  writeFileSync(STORE_PATH, JSON.stringify(propertyStore, null, 2), 'utf8');
}

function normalizeProperty(input: Partial<RawProperty> & Pick<RawProperty, 'title' | 'surveyNo' | 'address'>): RawProperty {
  return {
    id: input.id || `prop-${Date.now()}`,
    title: input.title,
    surveyNo: input.surveyNo,
    address: input.address,
    locality: input.locality || input.address.split(',')[0]?.trim() || '',
    lat: Number(input.lat ?? 11.025),
    lng: Number(input.lng ?? 76.963),
    area: Number(input.area ?? 1000),
    areaUnit: input.areaUnit || 'sq ft',
    price: Number(input.price ?? 1000000),
    pricePerSqft: Number(input.pricePerSqft ?? Math.round(Number(input.price ?? 1000000) / Math.max(Number(input.area ?? 1000), 1))),
    propertyType: input.propertyType || 'Residential',
    zoning: input.zoning || 'Residential Zone',
    roadSurface: input.roadSurface || 'Tar Road',
    facing: input.facing || 'East',
    elevation: input.elevation || 'Flat terrain',
    waterSource: input.waterSource || 'Borewell',
    electricity: input.electricity || 'TANGEDCO connected',
    drainage: input.drainage || 'Open drainage',
    valuationInputs: {
      locationScore: Number(input.valuationInputs?.locationScore ?? 5),
      roadWidthFt: Number(input.valuationInputs?.roadWidthFt ?? 20),
      nearbyAmenityScore: Number(input.valuationInputs?.nearbyAmenityScore ?? 5),
      utilityScore: Number(input.valuationInputs?.utilityScore ?? 5),
      developmentScore: Number(input.valuationInputs?.developmentScore ?? 6),
      legalRiskScore: Number(input.valuationInputs?.legalRiskScore ?? 5),
    },
    nearby: Array.isArray(input.nearby) ? input.nearby : [],
    owner: input.owner || '',
    registrationDate: input.registrationDate || '',
    encumbrance: input.encumbrance || 'Clear',
    documents: Array.isArray(input.documents) ? input.documents : [],
  };
}

let propertyStore: RawProperty[] = loadStore();

export function listProperties(): RawProperty[] {
  return propertyStore.map(cloneRawProperty);
}

export function getPropertyById(id: string): PropertyData | undefined {
  const property = propertyStore.find((p) => p.id === id);
  return property ? evaluateProperty(cloneRawProperty(property)) : undefined;
}

export function createProperty(input: Partial<RawProperty> & Pick<RawProperty, 'title' | 'surveyNo' | 'address'>): RawProperty {
  const created = normalizeProperty(input);
  persistStore([...propertyStore, created]);
  return cloneRawProperty(created);
}

export function updatePropertyRecord(id: string, changes: Partial<RawProperty>): RawProperty | null {
  const index = propertyStore.findIndex((property) => property.id === id);
  if (index === -1) return null;
  const merged = normalizeProperty({ ...propertyStore[index], ...changes, id });
  const next = [...propertyStore];
  next[index] = merged;
  persistStore(next);
  return cloneRawProperty(merged);
}

export function deletePropertyRecord(id: string): boolean {
  const next = propertyStore.filter((property) => property.id !== id);
  if (next.length === propertyStore.length) return false;
  persistStore(next);
  return true;
}

export function formatPrice(num: number): string {
  if (num >= 10000000) return `Rs ${(num / 10000000).toFixed(1)} Cr`;
  if (num >= 100000) return `Rs ${(num / 100000).toFixed(1)} L`;
  return `Rs ${num.toLocaleString('en-IN')}`;
}

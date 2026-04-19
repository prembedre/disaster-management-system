export interface Donation {
  donation_id: number;
  disaster_id: number;
  donor_name: string;
  donor_type: 'Individual' | 'Corporate' | 'Government' | 'NGO' | 'International Org' | 'Anonymous';
  donation_type: 'Monetary' | 'Material' | 'Both';
  monetary_amount: number;
  currency: string;
  material_description: string | null;
  donation_date: string;
  acknowledgment_sent: boolean;
  created_at: string;
}

export interface DonationCreateRequest {
  disaster_id: number;
  donor_name: string;
  donor_type: string;
  donation_type: string;
  monetary_amount?: number;
  currency?: string;
  material_description?: string;
  donation_date: string;
}

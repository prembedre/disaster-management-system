export interface Resource {
  resource_id: number;
  resource_name: string;
  resource_category: 'Food' | 'Water' | 'Medicine' | 'Shelter' | 'Clothing' | 'Hygiene Kit' | 'Baby Supplies' | 'Tools' | 'Communication Equipment' | 'Other';
  unit_of_measurement: string;
  is_perishable: boolean;
  shelf_life_days: number | null;
}

export interface CampResource {
  camp_resource_id: number;
  camp_id: number;
  resource_id: number;
  resource_name: string;
  quantity_available: number;
  quantity_reserved: number;
  minimum_required: number;
  last_restocked_at: string;
  created_at: string;
  updated_at: string;
}

export interface ResourceDistribution {
  distribution_id: number;
  camp_resource_id: number;
  victim_id: number;
  distributed_by_volunteer_id: number | null;
  quantity_distributed: number;
  distribution_date: string;
  priority_at_distribution: 'Low' | 'Medium' | 'High' | 'Critical';
  notes: string | null;
}

export interface ResourceAllocationRequest {
  camp_id: number;
  resource_id: number;
  total_quantity_to_distribute: number;
}

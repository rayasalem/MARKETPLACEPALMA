
import { palestineVillages, City, Village } from '../data/palestine-villages';
import { ActionResponse, ShipmentBody, ShipmentType, ServiceType, PkgUnitType, FlashlineShipmentResponse, Order, User } from '../types';
import { logEmail } from './emailService';

const FL_CONFIG = {
  BASE_URL: "https://apisv2.logestechs.com/api",
  EMAIL: "test", 
  PASSWORD: "test", 
  COMPANY_ID: 1 
};

let cachedToken: string | null = null;

const safeParseJson = async (response: Response) => {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    return { error: "Non-JSON response received from server", raw: text.substring(0, 100) };
  }
};

export const cancelLogestechsShipment = async (
  shipmentId: string | number,
  email: string,
  password: string
): Promise<ActionResponse<any>> => {
  const timestamp = new Date().toISOString();
  
  if (typeof shipmentId === 'string' && shipmentId.startsWith('FL-')) {
    return {
      success: true,
      data: { message: "Simulated cancellation successful", id: shipmentId },
      timestamp
    };
  }

  const url = `${FL_CONFIG.BASE_URL}/guests/634/packages/${shipmentId}/cancel`;
  
  try {
    const response = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password: password.trim() })
    });
    const data = await safeParseJson(response);
    if (response.ok) {
      return { success: true, data, timestamp };
    } else {
      return { success: false, error: data.message || "Failed", data, timestamp };
    }
  } catch (err: any) {
    return { success: false, error: err.message, timestamp };
  }
};

export const validateShipmentPayload = (body: ShipmentBody): { valid: boolean; error?: string } => {
  const { pkg, destinationAddress, originAddress } = body;
  if (!pkg.receiverPhone || pkg.receiverPhone.length < 9) return { valid: false, error: "رقم هاتف المستلم غير صحيح" };
  if (!destinationAddress.cityId || !destinationAddress.villageId) return { valid: false, error: "العنوان غير مكتمل" };
  return { valid: true };
};

export const prepareShipmentPayload = (params: {
  orderId: string;
  productName: string;
  category: string;
  price: number;
  customer: { 
    name: string; 
    email: string; 
    phone: string; 
    phone2?: string; 
    address: string; 
    cityId: number; 
    villageId: number; 
    regionId: number; 
    notes?: string; 
    type: ShipmentType 
  };
  merchant: { 
    name: string; 
    businessName: string; 
    phone: string; 
    phone2?: string;
    address: string; 
    cityId: number; 
    villageId: number; 
    regionId: number;
  };
}): ShipmentBody => {
  return {
    pkgUnitType: "METRIC",
    pkg: {
      cod: params.customer.type === 'COD' ? params.price : 0,
      notes: `${params.customer.notes || ''} | Palma Ref: ${params.orderId}`,
      invoiceNumber: params.orderId,
      senderName: params.merchant.name,
      receiverName: params.customer.name,
      businessSenderName: params.merchant.businessName,
      senderPhone: params.merchant.phone,
      senderPhone2: params.merchant.phone2 || "",
      receiverPhone: params.customer.phone,
      receiverPhone2: params.customer.phone2 || "",
      quantity: 1,
      description: `${params.productName}`,
      shipmentType: params.customer.type,
      serviceType: "STANDARD",
      toCollectFromReceiver: 0
    },
    destinationAddress: {
      addressLine1: params.customer.address,
      addressLine2: "", 
      cityId: params.customer.cityId,
      villageId: params.customer.villageId,
      regionId: params.customer.regionId
    },
    originAddress: {
      addressLine1: params.merchant.address,
      addressLine2: "",
      cityId: params.merchant.cityId,
      villageId: params.merchant.villageId,
      regionId: params.merchant.regionId
    }
  };
};

const loginFlashline = async (): Promise<string | null> => {
  if (FL_CONFIG.EMAIL === "test") return "SIMULATED_TOKEN_" + Date.now();
  if (cachedToken) return cachedToken;
  try {
    const response = await fetch(`${FL_CONFIG.BASE_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: FL_CONFIG.EMAIL, password: FL_CONFIG.PASSWORD }),
      signal: AbortSignal.timeout(5000)
    });
    if (response.ok) {
      const data = await response.json();
      cachedToken = data.token || null;
    }
  } catch (e) { console.warn('[FLASHLINE] Auth server unreachable'); }
  return cachedToken;
};

export const createShipment = async (shipmentData: ShipmentBody): Promise<FlashlineShipmentResponse> => {
  const validation = validateShipmentPayload(shipmentData);
  if (!validation.valid) return { success: false, error: validation.error };

  const finalPayload = { ...shipmentData, email: FL_CONFIG.EMAIL, password: FL_CONFIG.PASSWORD };

  if (FL_CONFIG.EMAIL === "test") {
    const mockId = `FL-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    return {
      success: true,
      shipmentId: mockId,
      trackingNumber: mockId,
      barcode: `PALMA-${shipmentData.pkg.invoiceNumber}`,
      barcodeImage: `https://bwipjs-api.metafloor.com/?bcid=code128&text=${mockId}&scale=2&rotate=N&includetext`,
      expectedDeliveryDate: new Date(Date.now() + 259200000).toISOString(),
      cost: 15,
      status: 'READY_FOR_PICKUP',
      payload: finalPayload
    };
  }
  
  // Real API Call logic omitted for brevity in mock fallback context, assume similar structure
  return { success: false, error: "Real API not configured" };
};

export const getShipmentStatus = async (shipmentId: string): Promise<string | null> => {
  if (shipmentId.startsWith('FL-')) return 'IN_TRANSIT';
  return null;
};

export const mapFlashlineStatus = (status: string | undefined): string => {
  if (!status) return "قيد المعالجة";
  const statusMap: Record<string, string> = {
    "READY_FOR_PICKUP": "جاهز للاستلام",
    "IN_TRANSIT": "قيد التوصيل",
    "CANCELLED": "ملغاة",
    "DELIVERED": "تم التسليم",
  };
  return statusMap[status] || status;
};

export const getShipmentLabels = async (shipmentIds: string[]): Promise<string | null> => {
  // Return a dummy PDF URL for simulation
  if (shipmentIds.length > 0) return `https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf`;
  return null;
};

export const automateShipmentCreation = async (order: Order, merchant: User): Promise<FlashlineShipmentResponse> => {
  const address = order.shippingAddress;
  if (!address) {
    return { success: false, error: "Missing shipping address" };
  }

  const villageId = address.villageId || (address.cityId * 100 + 1);
  const regionId = address.regionId || 1;
  const items = order.items || [];
  const price = order.totalAmount || 0;

  const shipmentBody = prepareShipmentPayload({
    orderId: order.id,
    productName: items.map(i => i.name).join(', '),
    category: 'General',
    price: price,
    customer: {
      name: order.shipping_name || address.phone, 
      email: 'customer@example.com',
      phone: address.phone,
      address: address.addressDetails,
      cityId: address.cityId,
      villageId: villageId,
      regionId: regionId,
      type: 'COD'
    },
    merchant: {
      name: merchant.name,
      businessName: merchant.companyName || merchant.name,
      phone: merchant.phone,
      address: merchant.city || 'Ramallah',
      cityId: 1,
      villageId: 101,
      regionId: 1
    }
  });

  const result = await createShipment(shipmentBody);

  if (result.success) {
    logEmail(merchant.email, `Shipment Created for Order #${order.id}`, `Tracking Number: ${result.trackingNumber}`);
    logEmail('customer@example.com', `Your order #${order.id} has been shipped`, `Track your package: ${result.trackingNumber}`);
  }

  return result;
};

// Updated Helpers for Data Access
export const getInternalCities = (): City[] => palestineVillages;

export const getInternalVillages = (cityId: number): Village[] => {
  const city = palestineVillages.find(c => c.id === cityId);
  return city ? city.villages : [];
};

export const resolveLocationName = (id: number, type: 'city' | 'village', lang: 'ar' | 'en' = 'ar'): string => {
  if (type === 'city') {
    const city = palestineVillages.find(c => c.id === id);
    if (!city) return '';
    return lang === 'ar' ? city.nameAr : city.nameEn;
  } else {
    // Search all cities for the village
    for (const city of palestineVillages) {
      const village = city.villages.find(v => v.id === id);
      if (village) return lang === 'ar' ? village.nameAr : village.nameEn;
    }
    return '';
  }
};

export const FlashLineService = {
    createShipment,
    getShipmentStatus,
    mapFlashlineStatus,
    prepareShipmentPayload,
    automateShipmentCreation,
    getInternalCities,
    getInternalVillages,
    getShipmentLabels,
    cancelLogestechsShipment,
    resolveLocationName
};


import { marketStore } from '../store';
import { User, Role } from '../types';

export const userService = {
  async register(user: User, password?: string, extraData?: any): Promise<{ success: boolean; error?: string }> {
    const data = { ...user, password, ...extraData };
    let result;

    try {
      switch (user.role) {
        case 'CUSTOMER':
        case Role.CUSTOMER:
          result = await marketStore.registerCustomer(data);
          break;
        case 'MERCHANT':
        case Role.MERCHANT:
          result = await marketStore.registerMerchant({ 
            ...data, 
            owner_name: user.name, 
            business_name: user.companyName,
            // Include location IDs if present in user object or extraData
            city_id: extraData?.city_id,
            village_id: extraData?.village_id,
            region_id: extraData?.region_id
          });
          break;
        case 'BROKER':
        case Role.BROKER:
          result = await marketStore.registerBroker({ ...data, company_name: user.companyName });
          break;
        case 'STUDENT':
        case Role.STUDENT:
          result = await marketStore.registerStudent(data);
          break;
        default:
          return { success: false, error: 'Invalid role' };
      }

      return { success: result.success, error: result.error };
    } catch (err: any) {
      return { success: false, error: err.message || 'Unknown error occurred' };
    }
  },

  async login(email: string, password?: string): Promise<{ success: boolean; user?: User; error?: string }> {
    const result = await marketStore.login(email, password || '');
    if (result.success && result.data) {
      return { success: true, user: result.data.user };
    }
    return { success: false, error: result.error };
  }
};

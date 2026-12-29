import Axios from '../Axios/Axios';

const BASE_URL = '/shop';

export const AddService = async (data: any) => {
    try {
        const response = await Axios.post(`${BASE_URL}/addService`, data);
        console.log(response, "response");
        return response.data; // { success, message, data }
    } catch (error) {
        console.error('Error adding service:', error);
        throw error;
    }
}

export const addnewShop = async (data: any) => {
    try {
        const response = await Axios.post(`${BASE_URL}/addShop`, data);
        return response.data; // { success, message, data }
    } catch (error) {
        console.error('Error adding shop:', error);
        throw error;
    }
}

export const getProfileShop = async () => {
    try {
        const response = await Axios.get(`${BASE_URL}/getMyProfile`);
        return response.data; // { success, message, data }
    } catch (error) {
        console.error('Error fetching profile shop:', error);
        throw error;
    }
}

export const updateShopProfile = async (ownerId: string, data: Record<string, unknown>) => {
    try {
        const response = await Axios.put(`/auth/shop-owner/${ownerId}`, data);
        return response.data; // { success, message, shopOwner }
    } catch (error) {
        console.error('Error updating shop owner profile:', error);
        throw error;
    }
}

export const getmyshops = async () => {
    try {
        const response = await Axios.get(`${BASE_URL}/viewMyshop`);
        return response.data; // { success, message, data }
    } catch (error) {
        console.error('Error fetching profile shop:', error);
        throw error;
    }
}

export const getShopWorkingHours = async (shopId: string) => {
    try {
        const response = await Axios.get(`${BASE_URL}/workingHours/getWorkingHoursByShop/${shopId}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching working hours:', error);
        throw error;
    }
}

export const updateWorkingHours = async (data: any) => {
    try {
        const response = await Axios.put(`${BASE_URL}/workingHours/updateWorkingHours`, data);
        return response.data;
    } catch (error) {
        console.error('Error updating working hours:', error);
        throw error;
    }
}

export const getShopServices = async (shopId: string) => {
    try {
        const response = await Axios.get(`${BASE_URL}/service/${shopId}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching shop services:', error);
        throw error;
    }
}

export const deleteService = async (serviceId: string) => {
    try {
        const response = await Axios.delete(`${BASE_URL}/deleteService/${serviceId}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting service:', error);
        throw error;
    }
}

export const getMyShopBookings = async (page = 1, limit = 50) => {
    try {
        const response = await Axios.get(`${BASE_URL}/viewMyBooking`, {
            params: { page, limit },
        });
        return response.data; // { success, message, pagination, data }
    } catch (error) {
        console.error('Error fetching owner shop bookings:', error);
        throw error;
    }
}

// code: a scanned QR code, or the booking ID (full or the last 8 characters)
export const lookupOwnerBooking = async (code: string) => {
    const response = await Axios.get(`${BASE_URL}/booking-lookup`, { params: { code } });
    return response.data; // { success, data: booking }
}

export const updateOwnerBookingStatus = async (bookingId: string, bookingStatus: string) => {
    try {
        const response = await Axios.put(`${BASE_URL}/booking-status/${bookingId}`, { bookingStatus });
        return response.data; // { success, message, data }
    } catch (error) {
        console.error('Error updating booking status:', error);
        throw error;
    }
}

export const updateShopSlotCapacity = async (slotCapacity: {
    Car: number;
    Bike: number;
    "Heavy Vehicle": number;
}) => {
    try {
        const response = await Axios.put(`${BASE_URL}/slot-capacity`, slotCapacity);
        return response.data; // { success, message, data }
    } catch (error) {
        console.error('Error updating slot capacity:', error);
        throw error;
    }
}
export type VehicleCategoryPayload = {
    category: "Car" | "Bike" | "Heavy Vehicle";
    enabled: boolean;
    subTypes: { name: string; note?: string }[];
};

export const getVehicleCategories = async () => {
    const response = await Axios.get(`${BASE_URL}/vehicle-categories`);
    return response.data; // { success, data: VehicleCategoryPayload[] }
}

export const updateVehicleCategories = async (vehicleCategories: VehicleCategoryPayload[]) => {
    const response = await Axios.put(`${BASE_URL}/vehicle-categories`, { vehicleCategories });
    return response.data; // { success, message, data }
}

export const editService = async (serviceId: string, data: any) => {
    const response = await Axios.put(`${BASE_URL}/editService/${serviceId}`, data);
    return response.data; // { success, message, service }
}

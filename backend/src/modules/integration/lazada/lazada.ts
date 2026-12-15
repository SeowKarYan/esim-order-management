export const updateLazadaPricing = async () => {
    try {
        return true
    } catch (err) {
        console.error(err)
        throw new Error("Failed to update lazada pricing");
    }
}
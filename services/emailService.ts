
export const logEmail = (to: string, subject: string, body: string) => {
  console.group(`%c📧 EMAIL NOTIFICATION`, 'color: #10b981; font-weight: bold; font-size: 12px;');
  console.log(`%cTo:`, 'font-weight: bold', to);
  console.log(`%cSubject:`, 'font-weight: bold', subject);
  console.log(`%cBody:`, 'font-weight: bold', body);
  console.log(`%cTimestamp:`, 'color: gray', new Date().toLocaleString());
  console.groupEnd();
};

export const sendEmail = async (params: { to: string, subject: string, html: string }) => {
  logEmail(params.to, params.subject, params.html);
};

export const getShipmentDetailsTemplate = (details: { customerName: string, orderId: string, shipmentId: string, barcodeImage: string, cod: number, deliveryDate: string, notes: string }) => ({
  subject: `Shipment Details for Order #${details.orderId}`,
  html: `
    <h1>Hello ${details.customerName},</h1>
    <p>Your order #${details.orderId} has been shipped via FlashLine.</p>
    <p><strong>Tracking Number:</strong> ${details.shipmentId}</p>
    <p><strong>Expected Delivery:</strong> ${new Date(details.deliveryDate).toLocaleDateString()}</p>
    <p><strong>COD Amount:</strong> ${details.cod} NIS</p>
    <br/>
    <img src="${details.barcodeImage}" alt="Barcode" />
    <p>Notes: ${details.notes}</p>
  `
});

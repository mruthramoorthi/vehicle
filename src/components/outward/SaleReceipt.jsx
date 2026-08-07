import React, { useRef } from 'react';
import { format } from 'date-fns';

const SaleReceipt = ({ data, onClose }) => {
  const receiptRef = useRef();

  const handlePrint = () => {
    const printContent = receiptRef.current;
    const win = window.open('', '_blank');
    win.document.write(`
      <html>
        <head>
          <title>Sale Receipt - ${data.make} ${data.model}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 40px; }
            .receipt { max-width: 600px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0; color: #666; }
            .section { margin-bottom: 20px; }
            .section h3 { border-bottom: 1px solid #ddd; padding-bottom: 8px; }
            .row { display: flex; justify-content: space-between; padding: 6px 0; }
            .total { font-size: 18px; font-weight: bold; border-top: 2px solid #333; padding-top: 10px; margin-top: 10px; }
            .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
            .payment-method { margin: 4px 0; }
          </style>
        </head>
        <body>
          <div class="receipt">${printContent.innerHTML}</div>
          <script>
            window.onload = function() { window.print(); }
          <\/script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="font-semibold">Sale Receipt</h3>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              🖨️ Print
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              Close
            </button>
          </div>
        </div>

        <div ref={receiptRef} className="p-6">
          <div className="header">
            <h1>VehicleConnect</h1>
            <p>Vehicle Sale Receipt</p>
            <p><strong>Receipt #:</strong> {data.id}</p>
          </div>

          <div className="section">
            <h3>Vehicle Details</h3>
            <div className="row">
              <span>Make & Model:</span>
              <span>{data.make} {data.model}</span>
            </div>
            <div className="row">
              <span>Year:</span>
              <span>{data.year}</span>
            </div>
            <div className="row">
              <span>Vehicle ID:</span>
              <span>{data.vehicle_id}</span>
            </div>
          </div>

          <div className="section">
            <h3>Sale Details</h3>
            <div className="row">
              <span>Date:</span>
              <span>{format(new Date(data.sold_date), 'dd/MM/yyyy')}</span>
            </div>
            <div className="row">
              <span>Time:</span>
              <span>{data.sold_time}</span>
            </div>
            <div className="row">
              <span>Party Type:</span>
              <span className="capitalize">{data.party_type}</span>
            </div>
            {data.party_type === 'customer' && (
              <>
                <div className="row">
                  <span>Customer Name:</span>
                  <span>{data.customer_name}</span>
                </div>
                <div className="row">
                  <span>Customer Mobile:</span>
                  <span>{data.customer_mobile}</span>
                </div>
              </>
            )}
            {data.party_type === 'dealer' && (
              <div className="row">
                <span>Dealer:</span>
                <span>{data.dealer_name}</span>
              </div>
            )}
            {data.category_name && (
              <div className="row">
                <span>Category:</span>
                <span>{data.category_name}</span>
              </div>
            )}
          </div>

          <div className="section">
            <h3>Financial Breakdown</h3>
            <div className="row">
              <span>Sale Amount:</span>
              <span>{formatCurrency(data.sale_amount)}</span>
            </div>
            <div className="row">
              <span>Discount:</span>
              <span>- {formatCurrency(data.discount)}</span>
            </div>
            <div className="row">
              <span>Commission:</span>
              <span>- {formatCurrency(data.commission)}</span>
            </div>
            <div className="row">
              <span>Tax:</span>
              <span>+ {formatCurrency(data.tax_amount)}</span>
            </div>
            <div className="row">
              <span>Round Off:</span>
              <span>+ {formatCurrency(data.round_off)}</span>
            </div>
            <div className="row total">
              <span>Final Amount:</span>
              <span>{formatCurrency(data.final_amount)}</span>
            </div>
          </div>

          <div className="section">
            <h3>Payment Details</h3>
            {data.payments && data.payments.map((payment, index) => (
              <div key={index} className="row payment-method">
                <span className="capitalize">{payment.payment_method}:</span>
                <span>{formatCurrency(payment.amount)}</span>
                {payment.reference_note && (
                  <span className="text-sm text-gray-500">({payment.reference_note})</span>
                )}
              </div>
            ))}
          </div>

          {data.notes && (
            <div className="section">
              <h3>Notes</h3>
              <p className="text-gray-600">{data.notes}</p>
            </div>
          )}

          <div className="footer">
            <p>Thank you for your business!</p>
            <p>Generated on {format(new Date(), 'dd/MM/yyyy HH:mm')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaleReceipt;
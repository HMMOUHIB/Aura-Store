import { EmptyState, Button } from '../../components/ui/index.jsx';

export default function AdminNotFound() {
  return (
    <div className="cc-page">
      <EmptyState title="This page isn’t part of the Command Center" action={<Button to="/admin">Back to the overview</Button>}>
        Check the address, or use ⌘K to jump to a product, an order or a customer.
      </EmptyState>
    </div>
  );
}

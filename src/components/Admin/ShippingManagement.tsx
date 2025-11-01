import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Truck, Plus, Save, X, Trash2, GripVertical } from 'lucide-react';

interface ShippingOption {
  id: string;
  name: string;
  code: string;
  price: number;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

interface NewShippingOption {
  name: string;
  code: string;
  price: string;
  description: string;
  is_active: boolean;
}

export function ShippingManagement() {
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editForm, setEditForm] = useState<Partial<ShippingOption>>({});
  const [newOption, setNewOption] = useState<NewShippingOption>({
    name: '',
    code: '',
    price: '0.00',
    description: '',
    is_active: true,
  });

  useEffect(() => {
    loadShippingOptions();
  }, []);

  const loadShippingOptions = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('shipping_options')
        .select('*')
        .order('sort_order', { ascending: true });

      if (fetchError) throw fetchError;

      setShippingOptions(data || []);
    } catch (err) {
      console.error('Error loading shipping options:', err);
      setError('Failed to load shipping options');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      setSaving(true);
      setError(null);

      console.log('Adding shipping option:', newOption);

      const maxSortOrder = Math.max(...shippingOptions.map(o => o.sort_order), 0);

      const { data, error: insertError } = await supabase
        .from('shipping_options')
        .insert({
          name: newOption.name,
          code: newOption.code,
          price: parseFloat(newOption.price),
          description: newOption.description || null,
          is_active: newOption.is_active,
          sort_order: maxSortOrder + 1,
        })
        .select();

      if (insertError) {
        console.error('Insert error:', insertError);
        throw insertError;
      }

      console.log('Successfully added:', data);

      setSuccess('Shipping option added successfully');
      setShowAddForm(false);
      setNewOption({
        name: '',
        code: '',
        price: '0.00',
        description: '',
        is_active: true,
      });
      await loadShippingOptions();

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error adding shipping option:', err);
      setError(`Failed to add shipping option: ${err.message}${err.details ? ` - ${err.details}` : ''}${err.hint ? ` (${err.hint})` : ''}`);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (option: ShippingOption) => {
    setEditingId(option.id);
    setEditForm(option);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleSave = async (id: string) => {
    try {
      setSaving(true);
      setError(null);

      const { error: updateError } = await supabase
        .from('shipping_options')
        .update({
          name: editForm.name,
          code: editForm.code,
          price: editForm.price,
          description: editForm.description || null,
          is_active: editForm.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (updateError) throw updateError;

      setSuccess('Shipping option updated successfully');
      setEditingId(null);
      setEditForm({});
      await loadShippingOptions();

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error updating shipping option:', err);
      setError(err.message || 'Failed to update shipping option');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const { error: deleteError } = await supabase
        .from('shipping_options')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      setSuccess('Shipping option deleted successfully');
      await loadShippingOptions();

      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      console.error('Error deleting shipping option:', err);
      setError(err.message || 'Failed to delete shipping option');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (id: string, direction: 'up' | 'down') => {
    const currentIndex = shippingOptions.findIndex(o => o.id === id);
    if (currentIndex === -1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= shippingOptions.length) return;

    try {
      setSaving(true);
      const reordered = [...shippingOptions];
      [reordered[currentIndex], reordered[newIndex]] = [reordered[newIndex], reordered[currentIndex]];

      const updates = reordered.map((option, index) => ({
        id: option.id,
        sort_order: index,
      }));

      for (const update of updates) {
        await supabase
          .from('shipping_options')
          .update({ sort_order: update.sort_order })
          .eq('id', update.id);
      }

      await loadShippingOptions();
    } catch (err) {
      console.error('Error reordering:', err);
      setError('Failed to reorder shipping options');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Truck className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Shipping Options</h2>
            <p className="text-sm text-gray-600">Manage delivery options and prices</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Option
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          {success}
        </div>
      )}

      {showAddForm && (
        <div className="bg-white border-2 border-blue-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Add New Shipping Option</h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name *
              </label>
              <input
                type="text"
                value={newOption.name}
                onChange={(e) => setNewOption({ ...newOption, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="DPD Next Day"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Code * (unique)
              </label>
              <input
                type="text"
                value={newOption.code}
                onChange={(e) => setNewOption({ ...newOption, code: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="dpd-next-day"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price (£) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={newOption.price}
                onChange={(e) => setNewOption({ ...newOption, price: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="new-active"
                checked={newOption.is_active}
                onChange={(e) => setNewOption({ ...newOption, is_active: e.target.checked })}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="new-active" className="text-sm font-medium text-gray-700">
                Active
              </label>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={newOption.description}
                onChange={(e) => setNewOption({ ...newOption, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={2}
                placeholder="Delivery details..."
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={saving || !newOption.name || !newOption.code}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? 'Adding...' : 'Add Option'}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                Order
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Code
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Description
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {shippingOptions.map((option, index) => (
              <tr key={option.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => handleReorder(option.id, 'up')}
                      disabled={index === 0 || saving}
                      className="text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <GripVertical className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleReorder(option.id, 'down')}
                      disabled={index === shippingOptions.length - 1 || saving}
                      className="text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <GripVertical className="w-4 h-4 rotate-180" />
                    </button>
                  </div>
                </td>
                {editingId === option.id ? (
                  <>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={editForm.name || ''}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={editForm.code || ''}
                        onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        value={editForm.price || 0}
                        onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) })}
                        className="w-full px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={editForm.description || ''}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        className="w-full px-2 py-1 border border-gray-300 rounded"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={editForm.is_active || false}
                        onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleSave(option.id)}
                          disabled={saving}
                          className="p-1 text-green-600 hover:text-green-700 disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" />
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          disabled={saving}
                          className="p-1 text-gray-600 hover:text-gray-700 disabled:opacity-50"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-4 py-3 text-sm text-gray-900">{option.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-600 font-mono">{option.code}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">£{option.price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{option.description || '-'}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          option.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {option.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(option)}
                          className="px-3 py-1 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(option.id, option.name)}
                          className="p-1 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

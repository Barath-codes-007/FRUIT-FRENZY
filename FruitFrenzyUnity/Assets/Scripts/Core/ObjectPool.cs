using System.Collections.Generic;
using UnityEngine;

namespace FruitFrenzy.Core
{
    /// <summary>
    /// Generic pre-warmed object pool avoiding GC spikes on iOS during dense fruit waves and bursts.
    /// </summary>
    public class ObjectPool<T> where T : Component
    {
        private readonly T _prefab;
        private readonly Transform _parent;
        private readonly Stack<T> _inactive;
        private readonly HashSet<T> _active;

        public int ActiveCount => _active.Count;
        public int InactiveCount => _inactive.Count;

        public ObjectPool(T prefab, int initialCapacity, Transform parent = null)
        {
            _prefab = prefab;
            _parent = parent;
            _inactive = new Stack<T>(initialCapacity);
            _active = new HashSet<T>();

            for (int i = 0; i < initialCapacity; i++)
            {
                var item = CreateNew();
                item.gameObject.SetActive(false);
                _inactive.Push(item);
            }
        }

        private T CreateNew()
        {
            var obj = Object.Instantiate(_prefab, _parent);
            return obj;
        }

        public T Rent(Vector3 position, Quaternion rotation)
        {
            T item = _inactive.Count > 0 ? _inactive.Pop() : CreateNew();
            var tr = item.transform;
            tr.SetPositionAndRotation(position, rotation);
            item.gameObject.SetActive(true);
            _active.Add(item);
            return item;
        }

        public void Return(T item)
        {
            if (item == null || !_active.Remove(item)) return;
            item.gameObject.SetActive(false);
            if (_parent != null) item.transform.SetParent(_parent, false);
            _inactive.Push(item);
        }

        public void ReturnAll()
        {
            if (_active.Count == 0) return;
            var temp = new List<T>(_active);
            for (int i = 0; i < temp.Count; i++)
            {
                Return(temp[i]);
            }
        }
    }
}

import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as ollama from '../services/ollama'

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

describe('ollama service', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  describe('discoverModels', () => {
    it('returns formatted ModelInfo array on success', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            models: [
              {
                name: 'qwen2.5:7b',
                model: 'qwen2.5:7b',
                modified_at: '2025-11-28T04:11:01Z',
                size: 4683087332,
                digest: 'abc',
                details: {
                  parameter_size: '7.6B',
                  format: 'gguf',
                  family: 'qwen2',
                  families: ['qwen2'],
                  quantization_level: 'Q4_K_M',
                  parent_model: '',
                },
              },
            ],
          }),
      })

      const models = await ollama.discoverModels()
      expect(models).toHaveLength(1)
      expect(models[0].name).toBe('qwen2.5:7b')
      expect(models[0].provider).toBe('ollama')
      expect(models[0].size).toBe('7.6B')
      expect(models[0].reachable).toBe(true)
    })

    it('throws ProviderUnreachableError when server is down', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Connection refused'))

      await expect(ollama.discoverModels()).rejects.toThrow('Cannot reach ollama')
    })
  })
})

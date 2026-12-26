import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import App from '../../src/App.vue'

describe('App', () => {
  it('renders the resume introduction with one primary heading', () => {
    const wrapper = mount(App)

    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.get('h1').text()).toContain('沈飞宏')
    expect(wrapper.get('h1').text()).toContain('Andre Shen')
    expect(wrapper.text()).toContain('Python 高级开发 / AI 应用工程')
  })
})

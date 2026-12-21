/* eslint-disable prettier/prettier */
/// <reference path="../manifest.d.ts" />

import type { ExtractBody, ExtractErrorResponse, ExtractQuery, ExtractQueryForGet, ExtractRawResponse, ExtractResponse, Method, PathWithRegistry, PatternsByMethod, RouteWithRegistry } from '@tuyau/core/types'
import type { InferInput, SimpleError } from '@vinejs/vine/types'
import type { routes } from './index.ts'

export type ParamValue = string | number | bigint | boolean

export interface Registry {
  'home': {
    methods: ["GET","HEAD"]
    pattern: '/'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'session.create': {
    methods: ["GET","HEAD"]
    pattern: '/login'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['create']>>>
    }
  }
  'session.store': {
    methods: ["POST"]
    pattern: '/login'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/user').loginValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/user').loginValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'dashboard': {
    methods: ["GET","HEAD"]
    pattern: '/dashboard'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: unknown
      errorResponse: unknown
      rawResponse: ExtractRawResponse<unknown>
    }
  }
  'session.destroy': {
    methods: ["POST"]
    pattern: '/logout'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/session_controller').default['destroy']>>>
    }
  }
  'captures.index': {
    methods: ["GET","HEAD"]
    pattern: '/captures'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['index']>>>
    }
  }
  'captures.show': {
    methods: ["GET","HEAD"]
    pattern: '/captures/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['show']>>>
    }
  }
  'captures.process': {
    methods: ["POST"]
    pattern: '/captures/:id/process'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['process']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['process']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['process']>>>
    }
  }
  'captures.raw': {
    methods: ["GET","HEAD"]
    pattern: '/captures/:id/raw'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['raw']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['raw']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['raw']>>>
    }
  }
  'captures.destroy': {
    methods: ["DELETE"]
    pattern: '/captures/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['destroy']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['destroy']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/captures_controller').default['destroy']>>>
    }
  }
  'social.index': {
    methods: ["GET","HEAD"]
    pattern: '/social'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['index']>>>
    }
  }
  'social.syncImmich': {
    methods: ["POST"]
    pattern: '/social/sync-immich'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['syncImmich']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['syncImmich']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['syncImmich']>>>
    }
  }
  'social.templates.updateStatus': {
    methods: ["POST"]
    pattern: '/social/templates/:id/status'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['updateTemplateStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['updateTemplateStatus']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['updateTemplateStatus']>>>
    }
  }
  'social.show': {
    methods: ["GET","HEAD"]
    pattern: '/social/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['show']>>>
    }
  }
  'social.update': {
    methods: ["PATCH"]
    pattern: '/social/:id'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['update']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['update']>>>
    }
  }
  'social.renderApprove': {
    methods: ["POST"]
    pattern: '/social/:id/render-approve'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['renderApprove']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['renderApprove']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['renderApprove']>>>
    }
  }
  'social.markPublished': {
    methods: ["POST"]
    pattern: '/social/:id/mark-published'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['markPublished']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['markPublished']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['markPublished']>>>
    }
  }
  'social.promoteTemplate': {
    methods: ["POST"]
    pattern: '/social/:id/promote-template'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').promoteTemplateValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/social').promoteTemplateValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['promoteTemplate']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['promoteTemplate']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_studio_controller').default['promoteTemplate']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'extension.ping': {
    methods: ["GET","HEAD"]
    pattern: '/api/extension/ping'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/extension_captures_controller').default['ping']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/extension_captures_controller').default['ping']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/extension_captures_controller').default['ping']>>>
    }
  }
  'extension.captures.store': {
    methods: ["POST"]
    pattern: '/api/extension/captures'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/capture').createCaptureValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/capture').createCaptureValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/extension_captures_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/extension_captures_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/extension_captures_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.media.upsert': {
    methods: ["POST"]
    pattern: '/api/social/media'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').upsertMediaValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/social').upsertMediaValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['upsert']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['upsert']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['upsert']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.media.search': {
    methods: ["POST"]
    pattern: '/api/social/media/search'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').searchMediaValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/social').searchMediaValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['search']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['search']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.media.syncDiff': {
    methods: ["POST"]
    pattern: '/api/social/media/sync-diff'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').syncDiffMediaValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/social').syncDiffMediaValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['syncDiff']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['syncDiff']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['syncDiff']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.posts.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/social/posts'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['index']>>>
    }
  }
  'social.posts.store': {
    methods: ["POST"]
    pattern: '/api/social/posts'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').createPostValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/social').createPostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.posts.update': {
    methods: ["PATCH"]
    pattern: '/api/social/posts/:id'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').updatePostValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/social').updatePostValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['update']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['update']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.posts.render': {
    methods: ["POST"]
    pattern: '/api/social/posts/:id/render'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['render']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['render']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['render']>>>
    }
  }
  'social.templates.index': {
    methods: ["GET","HEAD"]
    pattern: '/api/social/templates'
    types: {
      body: {}
      paramsTuple: []
      params: {}
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['index']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['index']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['index']>>>
    }
  }
  'social.templates.show': {
    methods: ["GET","HEAD"]
    pattern: '/api/social/templates/:slug'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { slug: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['show']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['show']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['show']>>>
    }
  }
  'social.templates.store': {
    methods: ["POST"]
    pattern: '/api/social/templates'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').createTemplateValidator)>>
      paramsTuple: []
      params: {}
      query: ExtractQuery<InferInput<(typeof import('#validators/social').createTemplateValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['store']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['store']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'social.templates.apiUpdateStatus': {
    methods: ["PATCH"]
    pattern: '/api/social/templates/:id/status'
    types: {
      body: ExtractBody<InferInput<(typeof import('#validators/social').updateTemplateStatusValidator)>>
      paramsTuple: [ParamValue]
      params: { id: ParamValue }
      query: ExtractQuery<InferInput<(typeof import('#validators/social').updateTemplateStatusValidator)>>
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['updateStatus']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['updateStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_templates_controller').default['updateStatus']>>> | { status: 422; response: { errors: SimpleError[] } }
    }
  }
  'internal.immich.proxy': {
    methods: ["GET","HEAD"]
    pattern: '/api/internal/immich/:assetId/:variant'
    types: {
      body: {}
      paramsTuple: [ParamValue, ParamValue]
      params: { assetId: ParamValue; variant: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['proxyImmich']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['proxyImmich']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['proxyImmich']>>>
    }
  }
  'social.immich.preview': {
    methods: ["GET","HEAD"]
    pattern: '/social/immich/:assetId/preview'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { assetId: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['proxyImmich']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['proxyImmich']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_media_controller').default['proxyImmich']>>>
    }
  }
  'social.media.serve': {
    methods: ["GET","HEAD"]
    pattern: '/social-media/:filename'
    types: {
      body: {}
      paramsTuple: [ParamValue]
      params: { filename: ParamValue }
      query: {}
      response: ExtractResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['serveMedia']>>>
      errorResponse: ExtractErrorResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['serveMedia']>>>
      rawResponse: ExtractRawResponse<Awaited<ReturnType<import('#controllers/social_posts_controller').default['serveMedia']>>>
    }
  }
}

export namespace Route {
  export type Request<Name extends keyof typeof routes> = RouteWithRegistry.Request<typeof routes, Name>
  export type Response<Name extends keyof typeof routes> = RouteWithRegistry.Response<typeof routes, Name>
  export type Params<Name extends keyof typeof routes> = RouteWithRegistry.Params<typeof routes, Name>
  export type Body<Name extends keyof typeof routes> = RouteWithRegistry.Body<typeof routes, Name>
  export type Query<Name extends keyof typeof routes> = RouteWithRegistry.Query<typeof routes, Name>
  export type Error<Name extends keyof typeof routes> = RouteWithRegistry.Error<typeof routes, Name>
}

export namespace Path {
  export type Request<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Request<typeof routes, M, P>
  export type Response<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Response<typeof routes, M, P>
  export type Params<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Params<typeof routes, M, P>
  export type Body<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Body<typeof routes, M, P>
  export type Query<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Query<typeof routes, M, P>
  export type Error<M extends Method, P extends PatternsByMethod<typeof routes, M>> =
    PathWithRegistry.Error<typeof routes, M, P>
}

import { WorkflowEntrypoint, WorkflowStep, WorkflowEvent } from 'cloudflare:workers';
import {NonRetryableError} from "cloudflare:workflows";

type Env = {
	MY_WORKFLOW: Workflow;
};

type Params = {
	mustRetry: boolean;
};

export class MyWorkflow extends WorkflowEntrypoint<Env, Params> {
	async run(event: WorkflowEvent<Params>, step: WorkflowStep) {

		await step.do(
			'make a call to write that could maybe, just might, fail',
			{
				retries: {
					limit: 5,
					delay: '5 second',
					backoff: 'constant',
				},
				timeout: '1 minute',
			},
			async () => {
				if(event.payload.mustRetry)
					throw new Error('Cannot perform the step, maybe just this time ?');
				else
					throw new NonRetryableError('This step fails and must not be retried')
			},
		);
	}
}

export default {
	async fetch(req: Request, env: Env): Promise<Response> {

		const mustRetry = req.url.includes('retry');

		let instance = await env.MY_WORKFLOW.create({params: {mustRetry}});
		return Response.json({
			id: instance.id,
			details: await instance.status(),
			url: req.url,
			mustRetry
		});
	},
};

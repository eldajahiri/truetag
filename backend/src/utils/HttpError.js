/** Gabim me status HTTP – kapet nga errorHandler dhe kthehet si { message } */
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}